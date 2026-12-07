import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../services/auth.service';
import { permitirRoles } from './auth.guard';

@Component({ template: '' })
class PantallaPrueba {}

describe('permitirRoles', () => {
  const sesion = signal<ReturnType<AuthService['sesion']>>(null);

  beforeEach(() => {
    sesion.set(null);
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { sesion } },
        provideRouter([
          { path: 'login', component: PantallaPrueba },
          { path: 'planes', component: PantallaPrueba },
          {
            path: 'torno',
            component: PantallaPrueba,
            canActivate: [permitirRoles('ADMIN', 'RECEPCION')],
          },
        ]),
      ],
    });
  });

  async function abrirTorno(): Promise<string> {
    await RouterTestingHarness.create('/torno');
    return TestBed.inject(Router).url;
  }

  function iniciarSesion(
    rol: 'ADMIN' | 'RECEPCION' | 'SOCIO',
    expiraEn = Date.now() + 60_000,
  ): void {
    sesion.set({
      token: 'token-de-prueba',
      tipo: 'Bearer',
      nomUsuario: 'cuenta',
      expiraEnSegundos: 3600,
      expiraEn,
      rol,
      idSocio: rol === 'SOCIO' ? 12 : null,
    });
  }

  it('redirige al login cuando falta la sesión', async () => {
    expect(await abrirTorno()).toBe('/login');
  });

  it('redirige al login cuando la sesión ha caducado', async () => {
    iniciarSesion('ADMIN', Date.now() - 1);
    expect(await abrirTorno()).toBe('/login');
  });

  it.each(['ADMIN', 'RECEPCION'] as const)('permite entrar al torno al rol %s', async (rol) => {
    iniciarSesion(rol);
    expect(await abrirTorno()).toBe('/torno');
  });

  it('redirige a planes si el rol carece de permiso', async () => {
    iniciarSesion('SOCIO');
    expect(await abrirTorno()).toBe('/planes');
  });
});
