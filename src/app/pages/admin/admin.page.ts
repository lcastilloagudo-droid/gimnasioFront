import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <nav class="nav nav-pills flex-wrap gap-2 mb-4" aria-label="Administración">
      <a class="nav-link" routerLink="socios" routerLinkActive="active" ariaCurrentWhenActive="page"
        >Estado de socios</a
      >
      <a class="nav-link" routerLink="cuotas" routerLinkActive="active" ariaCurrentWhenActive="page"
        >Generar cuotas</a
      >
      <a
        class="nav-link"
        routerLink="ingresos"
        routerLinkActive="active"
        ariaCurrentWhenActive="page"
        >Informe de ingresos</a
      >
    </nav>
    <router-outlet />
  `,
})
export class AdminPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      const sesion = this.auth.sesion();
      if (sesion?.rol !== 'ADMIN') void this.router.navigateByUrl(sesion ? '/planes' : '/login');
    });
  }
}
