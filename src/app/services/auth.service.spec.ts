import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { TokenResponse } from '../models/auth';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const clave = 'fitzone.sesion';
  const respuesta: TokenResponse = {
    token: 'token-de-prueba',
    tipo: 'Bearer',
    expiraEnSegundos: 3600,
    nomUsuario: 'recepcion',
    rol: 'RECEPCION',
    idSocio: null,
  };

  beforeEach(() => {
    sessionStorage.removeItem(clave);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    TestBed.inject(AuthService).cerrarSesion();
    TestBed.inject(HttpTestingController).verify();
  });

  it('guarda el token y borra la sesión al salir', () => {
    const auth = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    auth.login({ nomUsuario: 'recepcion', password: 'solo-para-la-peticion' }).subscribe();

    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/login`);
    expect(peticion.request.method).toBe('POST');
    peticion.flush(respuesta);

    expect(auth.sesion()?.token).toBe(respuesta.token);
    expect(sessionStorage.getItem(clave)).not.toContain('solo-para-la-peticion');
    auth.cerrarSesion();
    expect(auth.sesion()).toBeNull();
    expect(sessionStorage.getItem(clave)).toBeNull();
  });

  it('recupera una sesión vigente y descarta una caducada', () => {
    sessionStorage.setItem(clave, JSON.stringify({ ...respuesta, expiraEn: Date.now() + 60_000 }));
    expect(TestBed.inject(AuthService).sesion()?.nomUsuario).toBe('recepcion');

    TestBed.inject(AuthService).cerrarSesion();
    sessionStorage.setItem(clave, JSON.stringify({ ...respuesta, expiraEn: Date.now() - 1 }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    expect(TestBed.inject(AuthService).sesion()).toBeNull();
    expect(sessionStorage.getItem(clave)).toBeNull();
  });
});
