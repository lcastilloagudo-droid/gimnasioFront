import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginRequest, RegistroRequest, TokenResponse, UsuarioResponse } from '../models/auth';

interface Sesion extends TokenResponse {
  expiraEn: number;
}

const CLAVE_SESION = 'fitzone.sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sesionActual = signal<Sesion | null>(null);
  private temporizador?: ReturnType<typeof setTimeout>;
  readonly sesion = this.sesionActual.asReadonly();
  readonly idSocio = computed(() => {
    const sesion = this.sesion();
    return sesion?.rol === 'SOCIO' && idSocioValido(sesion.idSocio) ? sesion.idSocio : null;
  });

  constructor() {
    const guardada = sessionStorage.getItem(CLAVE_SESION);
    if (!guardada) return;

    try {
      const sesion = JSON.parse(guardada) as Sesion | null;
      if (
        sesion?.token &&
        Number.isFinite(sesion.expiraEn) &&
        sesion.expiraEn > Date.now() &&
        (sesion.rol !== 'SOCIO' || idSocioValido(sesion.idSocio))
      ) {
        this.activar(sesion);
        return;
      }
    } catch {
      // Una sesión local dañada se descarta al arrancar.
    }
    this.cerrarSesion();
  }

  login(credenciales: LoginRequest) {
    return this.http.post<TokenResponse>(`${environment.apiBaseUrl}/auth/login`, credenciales).pipe(
      tap((respuesta) => {
        const sesion = {
          ...respuesta,
          expiraEn: Date.now() + respuesta.expiraEnSegundos * 1000,
        };
        sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
        this.activar(sesion);
      }),
    );
  }

  registrar(datos: RegistroRequest) {
    return this.http.post<UsuarioResponse>(`${environment.apiBaseUrl}/auth/registro`, datos);
  }

  cerrarSesion(): void {
    clearTimeout(this.temporizador);
    this.sesionActual.set(null);
    sessionStorage.removeItem(CLAVE_SESION);
  }

  private activar(sesion: Sesion): void {
    clearTimeout(this.temporizador);
    this.sesionActual.set(sesion);
    this.temporizador = setTimeout(() => this.cerrarSesion(), sesion.expiraEn - Date.now());
  }
}

function idSocioValido(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0;
}
