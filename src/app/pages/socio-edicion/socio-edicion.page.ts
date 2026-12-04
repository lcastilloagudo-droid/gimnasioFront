import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { Plan } from '../../models/plan';
import { Socio } from '../../models/socio';
import { AuthService } from '../../services/auth.service';
import { PlanService } from '../../services/plan.service';
import { SocioService } from '../../services/socio.service';
import { correoConDominio, mensajeCorreo } from '../../utils/correo';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './socio-edicion.page.html',
})
export class SocioEdicionPage {
  private readonly socios = inject(SocioService);
  private readonly planesService = inject(PlanService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly formulario = this.fb.group({
    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.pattern(correoConDominio),
        Validators.maxLength(255),
      ],
    ],
    telefono: ['', Validators.maxLength(20)],
    matricula: [''],
    idPlan: this.fb.control<number | null>(null),
  });
  protected readonly socio = signal<Socio | null>(null);
  protected readonly planes = signal<Plan[]>([]);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly errorCarga = signal('');
  protected readonly error = signal('');
  protected readonly guardado = signal(false);

  constructor() {
    effect(() => {
      if (!this.auth.sesion()) void this.router.navigateByUrl('/login');
    });
    this.cargar();
  }

  protected cargar(): void {
    if (!Number.isSafeInteger(this.id) || this.id <= 0) {
      this.errorCarga.set('El identificador del socio no es válido.');
      return;
    }
    this.errorCarga.set('');
    this.cargando.set(true);
    forkJoin({ socio: this.socios.obtener(this.id), planes: this.planesService.listar() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: ({ socio, planes }) => {
          this.planes.set(planes);
          this.cargarDatos(socio);
        },
        error: (error: unknown) =>
          this.errorCarga.set(this.detalle(error, 'No se pudo cargar la ficha o los planes.')),
      });
  }

  protected guardar(): void {
    const socio = this.socio();
    if (!socio || this.guardando()) return;
    this.guardado.set(false);

    const valores = this.formulario.getRawValue();
    const matricula = valores.matricula.trim().toUpperCase();
    if (this.formulario.controls.email.invalid) {
      this.error.set(mensajeCorreo);
      return;
    }
    if (this.formulario.invalid) {
      this.error.set('Revisa el correo electrónico y el teléfono.');
      return;
    }
    if (matricula && !/^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(matricula)) {
      this.error.set('Introduce una matrícula con el formato 1234BCD.');
      return;
    }
    if (socio.activo && valores.idPlan === null) {
      this.error.set('Un socio activo debe tener un plan.');
      return;
    }

    this.error.set('');
    this.guardando.set(true);
    this.socios
      .actualizar(socio.id, {
        email: valores.email.trim(),
        telefono: valores.telefono.trim() || null,
        matricula: matricula || null,
        idPlan: valores.idPlan,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: (actualizado) => {
          this.cargarDatos(actualizado);
          this.guardado.set(true);
        },
        error: (error: unknown) =>
          this.error.set(this.detalle(error, 'No se pudieron guardar los cambios.')),
      });
  }

  private cargarDatos(socio: Socio): void {
    this.socio.set(socio);
    this.formulario.reset({
      email: socio.email,
      telefono: socio.telefono ?? '',
      matricula: socio.matricula ?? '',
      idPlan: socio.plan?.id ?? null,
    });
  }

  private detalle(error: unknown, alternativo: string): string {
    const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
    return typeof detalle === 'string' ? detalle : alternativo;
  }
}
