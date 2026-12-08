import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { GeneracionCuotasResponse, PeriodoCuotas } from '../../models/cuota';
import { CuotaService } from '../../services/cuota.service';
import { meses, periodoActual } from '../../utils/periodo';

@Component({
  imports: [ReactiveFormsModule],
  templateUrl: './admin-cuotas.page.html',
})
export class AdminCuotasPage {
  private readonly cuotas = inject(CuotaService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly periodo = periodoActual();
  protected readonly meses = meses;
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    mes: [this.periodo.mes, [Validators.required, Validators.min(1), Validators.max(12)]],
    anio: [
      this.periodo.anio,
      [
        Validators.required,
        Validators.min(2000),
        Validators.max(2100),
        Validators.pattern(/^\d{4}$/),
      ],
    ],
  });
  protected readonly confirmarPeriodo = signal<PeriodoCuotas | null>(null);
  protected readonly generando = signal(false);
  protected readonly resultado = signal<(GeneracionCuotasResponse & PeriodoCuotas) | null>(null);
  protected readonly error = signal('');

  protected preparar(): void {
    if (this.generando() || this.confirmarPeriodo()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.error.set('');
    this.resultado.set(null);
    this.confirmarPeriodo.set(this.formulario.getRawValue());
  }

  protected generar(): void {
    const periodo = this.confirmarPeriodo();
    if (!periodo || this.generando()) return;

    this.generando.set(true);
    this.cuotas
      .generar(periodo)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.generando.set(false)),
      )
      .subscribe({
        next: (respuesta) => this.resultado.set({ ...periodo, ...respuesta }),
        error: (error: unknown) => {
          const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
          this.error.set(
            typeof detalle === 'string' ? detalle : 'No se pudieron generar las cuotas.',
          );
        },
      });
    this.confirmarPeriodo.set(null);
  }
}
