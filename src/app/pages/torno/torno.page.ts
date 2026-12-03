import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, finalize, merge, Observable, of, Subject, switchMap, timer } from 'rxjs';
import { AforoResponse, MotivoDenegacion } from '../../models/acceso';
import { AccesoService } from '../../services/acceso.service';
import { AuthService } from '../../services/auth.service';

const MOTIVOS: Record<MotivoDenegacion, string> = {
  INACTIVO: 'El socio está inactivo.',
  CUOTA_PENDIENTE: 'El socio tiene pendiente la cuota del mes.',
  YA_DENTRO: 'El socio ya tiene una entrada abierta.',
  AFORO_COMPLETO: 'Se ha alcanzado el aforo máximo.',
};

function dniValido(dni: string): boolean {
  return (
    /^[0-9]{8}[A-Z]$/.test(dni) &&
    'TRWAGMYFPDXBNJZSQVHLCKE'[Number(dni.slice(0, 8)) % 23] === dni[8]
  );
}

@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './torno.page.html',
})
export class TornoPage {
  private readonly accesos = inject(AccesoService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly actualizarAforo = new Subject<void>();

  protected readonly dni = new FormControl('', { nonNullable: true });
  protected readonly aforo = signal<AforoResponse | null>(null);
  protected readonly errorAforo = signal(false);
  protected readonly enviando = signal(false);
  protected readonly aviso = signal<{
    tipo: 'success' | 'warning' | 'danger';
    texto: string;
  } | null>(null);

  constructor() {
    effect(() => {
      if (!this.auth.sesion()) void this.router.navigateByUrl('/login');
    });

    merge(timer(0, 10_000), this.actualizarAforo)
      .pipe(
        switchMap((): Observable<AforoResponse | null> =>
          this.accesos.aforo().pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((aforo) => {
        this.errorAforo.set(aforo === null);
        this.aforo.set(aforo);
      });
  }

  protected reintentarAforo(): void {
    this.actualizarAforo.next();
  }

  protected registrar(operacion: 'entrada' | 'salida'): void {
    if (this.enviando()) return;
    const dni = this.dni.value.trim().toUpperCase();
    if (!dniValido(dni)) {
      this.aviso.set({
        tipo: 'danger',
        texto: 'Introduce un DNI válido, con ocho cifras y su letra.',
      });
      return;
    }

    this.aviso.set(null);
    this.enviando.set(true);
    this.accesos
      .registrar(operacion, { dni })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.enviando.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          if (respuesta.resultado === 'DENEGADO') {
            const motivo = respuesta.motivoDenegacion;
            this.aviso.set({
              tipo: 'warning',
              texto: motivo ? `Acceso denegado. ${MOTIVOS[motivo]}` : 'Acceso denegado.',
            });
          } else {
            const texto = operacion === 'entrada' ? 'Entrada permitida.' : 'Salida registrada.';
            this.aviso.set({ tipo: 'success', texto });
          }
          this.dni.reset();
          this.actualizarAforo.next();
        },
        error: (error: unknown) => {
          const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
          this.aviso.set({
            tipo: 'danger',
            texto: typeof detalle === 'string' ? detalle : 'No se pudo registrar el acceso.',
          });
        },
      });
  }
}
