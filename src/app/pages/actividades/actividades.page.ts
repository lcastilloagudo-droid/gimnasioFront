import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, finalize, map, of, startWith, Subject, switchMap } from 'rxjs';
import { Actividad } from '../../models/actividad';
import { ActividadService } from '../../services/actividad.service';
import { AuthService } from '../../services/auth.service';

type EstadoAgenda =
  { tipo: 'cargando' } | { tipo: 'error' } | { tipo: 'listo'; actividades: Actividad[] };

const relojMadrid = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function ahoraEnMadrid(): string {
  const partes = Object.fromEntries(
    relojMadrid.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${partes['year']}-${partes['month']}-${partes['day']}T${partes['hour']}:${partes['minute']}:${partes['second']}`;
}

@Component({
  imports: [RouterLink],
  templateUrl: './actividades.page.html',
  styleUrl: './actividades.page.css',
  host: { class: 'fondo-oscuro' },
})
export class ActividadesPage {
  private readonly servicio = inject(ActividadService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consulta = new Subject<string>();

  protected readonly fecha = signal(ahoraEnMadrid().slice(0, 10));
  protected readonly estado = signal<EstadoAgenda>({ tipo: 'cargando' });
  protected readonly rol = computed(() => this.auth.sesion()?.rol);
  protected readonly enviando = signal<number | null>(null);
  protected readonly reservadas = signal(new Set<number>());
  protected readonly aviso = signal<{ error: boolean; texto: string } | null>(null);

  constructor() {
    this.consulta
      .pipe(
        startWith(this.fecha()),
        switchMap((fecha) => {
          this.estado.set({ tipo: 'cargando' });
          return this.servicio.listar(fecha).pipe(
            map((actividades): EstadoAgenda => ({ tipo: 'listo', actividades })),
            catchError(() => of<EstadoAgenda>({ tipo: 'error' })),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((estado) => this.estado.set(estado));
  }

  protected consultar(fecha: string): void {
    this.fecha.set(fecha);
    this.aviso.set(null);
    this.consulta.next(fecha);
  }

  protected yaEmpezo(actividad: Actividad): boolean {
    return actividad.fechaHora <= ahoraEnMadrid();
  }

  protected reservar(actividad: Actividad): void {
    if (
      this.rol() !== 'SOCIO' ||
      this.enviando() !== null ||
      actividad.plazasLibres < 1 ||
      this.yaEmpezo(actividad) ||
      this.reservadas().has(actividad.id)
    )
      return;

    this.aviso.set(null);
    this.enviando.set(actividad.id);
    this.servicio
      .reservar(actividad.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.enviando.set(null)),
      )
      .subscribe({
        next: (reserva) => {
          this.reservadas.update((ids) => new Set(ids).add(reserva.idActividad));
          this.aviso.set({ error: false, texto: `Reserva confirmada para ${actividad.nombre}.` });
          this.consulta.next(this.fecha());
        },
        error: (error: unknown) => {
          const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
          this.aviso.set({
            error: true,
            texto: typeof detalle === 'string' ? detalle : 'No se pudo completar la reserva.',
          });
        },
      });
  }
}
