import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Plan } from '../../models/plan';
import { Socio } from '../../models/socio';
import { AuthService } from '../../services/auth.service';
import { PlanService } from '../../services/plan.service';
import { SocioService } from '../../services/socio.service';
import { dniValido } from '../../utils/dni';
import { correoConDominio, mensajeCorreo } from '../../utils/correo';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './socio-alta.page.html',
})
export class SocioAltaPage {
  private readonly socios = inject(SocioService);
  private readonly planService = inject(PlanService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly formulario = this.fb.group({
    dni: ['', Validators.required],
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', [Validators.required, Validators.maxLength(150)]],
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
  protected readonly planes = signal<Plan[]>([]);
  protected readonly cargandoPlanes = signal(false);
  protected readonly errorPlanes = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  protected readonly creado = signal<Socio | null>(null);

  constructor() {
    effect(() => {
      if (!this.auth.sesion()) void this.router.navigateByUrl('/login');
    });
    this.cargarPlanes();
  }

  protected cargarPlanes(): void {
    this.cargandoPlanes.set(true);
    this.errorPlanes.set(false);
    this.planService
      .listar()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoPlanes.set(false)),
      )
      .subscribe({
        next: (planes) => this.planes.set(planes),
        error: () => this.errorPlanes.set(true),
      });
  }

  protected guardar(): void {
    if (this.guardando() || this.creado()) return;

    const valores = this.formulario.getRawValue();
    const dni = valores.dni.trim().toUpperCase();
    const nombre = valores.nombre.trim();
    const apellidos = valores.apellidos.trim();
    const email = valores.email.trim();
    const matricula = valores.matricula.trim().toUpperCase();
    if (!dniValido(dni)) {
      this.error.set('Introduce un DNI válido, con ocho cifras y su letra.');
      return;
    }
    if (this.formulario.controls.email.invalid) {
      this.error.set(mensajeCorreo);
      return;
    }
    if (this.formulario.invalid || !nombre || !apellidos || !email) {
      this.error.set('Revisa el nombre, los apellidos y el correo electrónico.');
      return;
    }
    if (matricula && !/^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(matricula)) {
      this.error.set('Introduce una matrícula con el formato 1234BCD.');
      return;
    }

    this.error.set('');
    this.guardando.set(true);
    this.socios
      .crear({
        dni,
        nombre,
        apellidos,
        email,
        telefono: valores.telefono.trim() || null,
        matricula: matricula || null,
        idPlan: valores.idPlan,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.guardando.set(false)),
      )
      .subscribe({
        next: (socio) => this.creado.set(socio),
        error: (error: unknown) => {
          const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
          this.error.set(
            typeof detalle === 'string' ? detalle : 'No se pudo dar de alta al socio.',
          );
        },
      });
  }
}
