import { DOCUMENT } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const base = inject(DOCUMENT).baseURI;
  const api = new URL(environment.apiBaseUrl, base);
  const destino = new URL(peticion.url, base);

  if (destino.origin !== api.origin || !destino.pathname.startsWith(`${api.pathname}/`)) {
    return siguiente(peticion);
  }

  const ruta = destino.pathname.slice(api.pathname.length);
  const esConsultaPublica =
    peticion.method === 'GET' && (ruta === '/planes' || ruta === '/actividades');
  if (ruta.startsWith('/auth/') || ruta.startsWith('/integracion/') || esConsultaPublica) {
    return siguiente(peticion);
  }

  const sesion = inject(AuthService).sesion();
  if (!sesion || sesion.expiraEn <= Date.now()) {
    return siguiente(peticion);
  }

  return siguiente(peticion.clone({ setHeaders: { Authorization: `Bearer ${sesion.token}` } }));
};
