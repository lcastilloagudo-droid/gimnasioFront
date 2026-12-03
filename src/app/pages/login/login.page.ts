import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nomUsuario: ['', [Validators.required, Validators.maxLength(100)]],
    password: ['', Validators.required],
  });

  protected entrar(): void {
    if (this.cargando()) return;

    this.error.set('');
    const { nomUsuario, password } = this.formulario.getRawValue();
    if (this.formulario.invalid || !nomUsuario.trim() || !password.trim()) {
      this.error.set('Escribe tu nombre de usuario y tu contraseña.');
      return;
    }

    this.cargando.set(true);
    this.auth
      .login({ nomUsuario: nomUsuario.trim(), password })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: () => void this.router.navigateByUrl('/planes'),
        error: (error: unknown) =>
          this.error.set(
            error instanceof HttpErrorResponse && error.status === 401
              ? 'El nombre de usuario o la contraseña no son correctos.'
              : 'No se pudo iniciar sesión. Inténtalo de nuevo.',
          ),
      });
  }
}
