import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { SocioAltaPage } from './socio-alta.page';

describe('SocioAltaPage', () => {
  it('envía el alta sin plan y muestra el estado devuelto por el backend', () => {
    TestBed.configureTestingModule({
      imports: [SocioAltaPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { sesion: signal({ rol: 'RECEPCION' }) } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const base = environment.apiBaseUrl;
    const fixture = TestBed.createComponent(SocioAltaPage);
    fixture.detectChanges();
    http.expectOne(`${base}/planes`).flush([{ id: 2, nombre: 'Premium' }]);
    fixture.detectChanges();

    const pantalla = fixture.nativeElement as HTMLElement;
    for (const [campo, valor] of Object.entries({
      dni: '12345678z',
      nombre: 'Ana',
      apellidos: 'Pérez',
      email: 'lucas@asd',
      telefono: '61178237',
    })) {
      const input = pantalla.querySelector<HTMLInputElement>(`#alta-${campo}`)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    }

    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Introduce un correo con un dominio completo');
    http.expectNone(`${base}/socios`);

    const email = pantalla.querySelector<HTMLInputElement>('#alta-email')!;
    email.value = 'ana@ejemplo.test';
    email.dispatchEvent(new Event('input'));
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    const peticion = http.expectOne(`${base}/socios`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      dni: '12345678Z',
      nombre: 'Ana',
      apellidos: 'Pérez',
      email: 'ana@ejemplo.test',
      telefono: '61178237',
      matricula: null,
      idPlan: null,
    });
    peticion.flush({ id: 21, nombre: 'Ana', apellidos: 'Pérez', activo: false });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Estado: inactivo.');
    http.verify();
  });
});
