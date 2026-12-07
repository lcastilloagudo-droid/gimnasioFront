import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, finalize, map, of, startWith, Subject, switchMap } from 'rxjs';
import { PeriodoCuotas, SocioMoroso } from '../../models/cuota';
import { CuotaService } from '../../services/cuota.service';

type EstadoPendientes =
  { tipo: 'cargando' } | { tipo: 'error' } | { tipo: 'listo'; cuotas: SocioMoroso[] };

function periodoActual(): PeriodoCuotas {
  const partes = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(new Date());

  return {
    mes: Number(partes.find(({ type }) => type === 'month')?.value),
    anio: Number(partes.find(({ type }) => type === 'year')?.value),
  };
}

@Component({
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './cuotas.page.html',
})
export class CuotasPage {
  private readonly servicio = inject(CuotaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consulta = new Subject<PeriodoCuotas>();
  protected readonly periodo = signal(periodoActual());
  protected readonly estado = signal<EstadoPendientes>({ tipo: 'cargando' });
  protected readonly cobroEnCurso = signal<number | null>(null);
  protected readonly aviso = signal<{ error: boolean; texto: string } | null>(null);
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    mes: [this.periodo().mes, [Validators.required, Validators.min(1), Validators.max(12)]],
    anio: [
      this.periodo().anio,
      [
        Validators.required,
        Validators.min(2000),
        Validators.max(2100),
        Validators.pattern(/^\d{4}$/),
      ],
    ],
  });
  protected readonly meses = Array.from({ length: 12 }, (_, indice) => ({
    numero: indice + 1,
    nombre: new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2026, indice, 1)),
    ),
  }));

  constructor() {
    this.consulta
      .pipe(
        startWith(this.periodo()),
        switchMap((periodo) => {
          this.estado.set({ tipo: 'cargando' });
          return this.servicio.pendientes(periodo).pipe(
            map((cuotas): EstadoPendientes => ({ tipo: 'listo', cuotas })),
            catchError(() => of<EstadoPendientes>({ tipo: 'error' })),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((estado) => this.estado.set(estado));
  }

  protected buscar(): void {
    if (this.cobroEnCurso() !== null || this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const periodo = this.formulario.getRawValue();
    this.aviso.set(null);
    this.periodo.set(periodo);
    this.recargar();
  }

  protected recargar(): void {
    this.consulta.next(this.periodo());
  }

  protected cobrar(cuota: SocioMoroso): void {
    if (this.cobroEnCurso() !== null) return;

    this.cobroEnCurso.set(cuota.idCuota);
    this.aviso.set(null);
    this.servicio
      .pagar({ idCuota: cuota.idCuota })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cobroEnCurso.set(null)),
      )
      .subscribe({
        next: () => {
          this.aviso.set({
            error: false,
            texto: `Pago registrado para ${cuota.nombre} ${cuota.apellidos}.`,
          });
          this.recargar();
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 409) {
            this.aviso.set({
              error: true,
              texto: 'La cuota ya estaba pagada. Se actualizará la lista.',
            });
            this.recargar();
            return;
          }
          const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
          this.aviso.set({
            error: true,
            texto: typeof detalle === 'string' ? detalle : 'No se pudo registrar el pago.',
          });
        },
      });
  }
}
