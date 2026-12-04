import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { dniValido } from '../../utils/dni';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.page.html',
})
export class RegistroPage {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly validarCampos = signal(false);
  protected readonly usuarioCreado = signal<string | null>(null);
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    dni: [
      '',
      (campo: AbstractControl<string>) => {
        const dni = String(campo.value).trim().toUpperCase();
        if (!/^[0-9]{8}[A-Z]$/.test(dni)) return { formato: true };
        return dniValido(dni) ? null : { letra: true };
      },
    ],
    nomUsuario: ['', [Validators.required, Validators.maxLength(100)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    codigoVinculacion: [
      '',
      [
        (campo: AbstractControl<string>) =>
          String(campo.value).trim() ? null : { required: true },
        Validators.maxLength(1024),
      ],
    ],
  });

  protected registrar(): void {
    if (this.cargando()) return;

    this.validarCampos.set(true);
    this.error.set('');
    const valores = this.formulario.getRawValue();
    const dni = valores.dni.trim().toUpperCase();
    const nomUsuario = valores.nomUsuario.trim();
    const codigoVinculacion = valores.codigoVinculacion.trim();
    const { dni: campoDni, codigoVinculacion: campoCodigo } = this.formulario.controls;
    if (campoDni.invalid || campoCodigo.invalid) return;

    if (!nomUsuario) {
      this.error.set('Introduce tu nombre de usuario.');
      return;
    }
    if (
      this.formulario.controls.password.invalid ||
      !valores.password.trim() ||
      new TextEncoder().encode(valores.password).length > 72
    ) {
      this.error.set('La contraseña debe tener al menos 8 caracteres y no superar los 72 bytes.');
      return;
    }
    if (this.formulario.invalid) {
      this.error.set('El nombre de usuario debe tener como máximo 100 caracteres.');
      return;
    }

    this.cargando.set(true);
    this.auth
      .registrar({ dni, nomUsuario, codigoVinculacion, password: valores.password })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (usuario) => {
          this.formulario.reset();
          this.usuarioCreado.set(usuario.nomUsuario);
        },
        error: (error: unknown) => this.error.set(mensajeRegistro(error)),
      });
  }
}

function mensajeRegistro(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 401) {
      return 'El código no es válido para este DNI o ha caducado. Pide uno nuevo en recepción.';
    }
    if (error.status === 409) {
      const detalle = error.error?.detail;
      return typeof detalle === 'string' ? detalle : 'El socio o el usuario ya tiene una cuenta.';
    }
  }
  return 'No se pudo crear la cuenta. Inténtalo de nuevo.';
}
