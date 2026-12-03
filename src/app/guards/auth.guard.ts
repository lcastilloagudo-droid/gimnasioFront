import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from '../models/auth';
import { AuthService } from '../services/auth.service';

export function permitirRoles(...roles: Rol[]): CanActivateFn {
  return () => {
    const sesion = inject(AuthService).sesion();
    const router = inject(Router);

    if (!sesion || sesion.expiraEn <= Date.now()) {
      return router.createUrlTree(['/login']);
    }

    return roles.includes(sesion.rol) ? true : router.createUrlTree(['/planes']);
  };
}
