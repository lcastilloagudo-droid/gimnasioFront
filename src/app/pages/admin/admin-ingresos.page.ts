import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { IngresoMensual } from '../../models/informe';
import { InformeService } from '../../services/informe.service';
import { meses, periodoActual } from '../../utils/periodo';

type EstadoInforme =
  | { tipo: 'cargando' }
  | { tipo: 'error'; anio: number; mensaje: string }
  | { tipo: 'listo'; anio: number; filas: IngresoMensual[] };

@Component({
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './admin-ingresos.page.html',
})
export class AdminIngresosPage {
  private readonly informes = inject(InformeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consulta = new Subject<number>();
  protected readonly meses = meses;
  protected readonly anio = new FormControl(periodoActual().anio, {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.min(2000),
      Validators.max(2100),
      Validators.pattern(/^\d{4}$/),
    ],
  });
  protected readonly estado = signal<EstadoInforme>({ tipo: 'cargando' });

  constructor() {
    this.consulta
      .pipe(
        startWith(this.anio.value),
        switchMap((anio) => {
          this.estado.set({ tipo: 'cargando' });
          return this.informes.ingresos(anio).pipe(
            map((filas): EstadoInforme => ({ tipo: 'listo', anio, filas })),
            catchError((error: unknown) => {
              const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
              return of<EstadoInforme>({
                tipo: 'error',
                anio,
                mensaje: typeof detalle === 'string' ? detalle : 'No se pudo cargar el informe.',
              });
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((estado) => this.estado.set(estado));
  }

  protected buscar(): void {
    if (this.anio.invalid) {
      this.anio.markAsTouched();
      return;
    }
    this.cargar(this.anio.value);
  }

  protected cargar(anio: number): void {
    this.consulta.next(anio);
  }
}
