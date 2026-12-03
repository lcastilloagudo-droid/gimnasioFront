import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const clave = 'fitzone.sesion';
  const base = environment.apiBaseUrl;
  let http: HttpClient;
  let pruebas: HttpTestingController;

  function guardarSesion(expiraEn: number): void {
    sessionStorage.setItem(
      clave,
      JSON.stringify({
        token: 'token-de-prueba',
        tipo: 'Bearer',
        expiraEnSegundos: 3600,
        nomUsuario: 'recepcion',
        rol: 'RECEPCION',
        expiraEn,
      }),
    );
  }

  beforeEach(() => {
    sessionStorage.removeItem(clave);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    pruebas = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    TestBed.inject(AuthService).cerrarSesion();
    pruebas.verify();
  });

  it('envía el JWT a una ruta protegida de FitZone', () => {
    guardarSesion(Date.now() + 60_000);
    const url = `${base}/accesos/aforo`;
    http.get(url).subscribe();
    const peticion = pruebas.expectOne(url);
    expect(peticion.request.headers.get('Authorization')).toBe('Bearer token-de-prueba');
    peticion.flush({});
  });

  it('omite el JWT en rutas públicas, de integración y de otros orígenes', () => {
    guardarSesion(Date.now() + 60_000);
    for (const url of [
      `${base}/auth/login`,
      `${base}/planes`,
      `${base}/actividades?fecha=2026-12-03`,
      `${base}/integracion/socios/dni/estado`,
      `${base}-externa/accesos/aforo`,
      'https://otro.example/api/v1/accesos/aforo',
    ]) {
      http.get(url).subscribe();
      const peticion = pruebas.expectOne(url);
      expect(peticion.request.headers.has('Authorization')).toBe(false);
      peticion.flush({});
    }
  });

  it('omite el JWT cuando la sesión ha caducado', () => {
    guardarSesion(Date.now() - 1);
    const url = `${base}/accesos/aforo`;
    http.get(url).subscribe();
    const peticion = pruebas.expectOne(url);
    expect(peticion.request.headers.has('Authorization')).toBe(false);
    peticion.flush({});
  });
});
