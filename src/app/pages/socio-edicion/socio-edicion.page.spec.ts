import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { SocioEdicionPage } from './socio-edicion.page';

describe('SocioEdicionPage', () => {
  it('carga la ficha y conserva el plan cuando se borra la matrícula', () => {
    TestBed.configureTestingModule({
      imports: [SocioEdicionPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 21 }) } },
        },
        { provide: AuthService, useValue: { sesion: signal({ rol: 'RECEPCION' }) } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const base = environment.apiBaseUrl;
    const url = `${base}/socios/21`;
    const plan = { id: 2, nombre: 'Premium' };
    const socio = {
      id: 21,
      dni: '12345678Z',
      nombre: 'Ana',
      apellidos: 'Pérez',
      activo: true,
      email: 'ana@ejemplo.test',
      telefono: null,
      matricula: '1234BCD',
      plan,
    };
    const fixture = TestBed.createComponent(SocioEdicionPage);
    fixture.detectChanges();
    http.expectOne(url).flush(socio);
    http.expectOne(`${base}/planes`).flush([plan]);
    fixture.detectChanges();

    const pantalla = fixture.nativeElement as HTMLElement;
    const matricula = pantalla.querySelector<HTMLInputElement>('#editar-matricula')!;
    expect(matricula.value).toBe('1234BCD');
    matricula.value = '';
    matricula.dispatchEvent(new Event('input'));
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

    const peticion = http.expectOne(url);
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({
      email: socio.email,
      telefono: null,
      matricula: null,
      idPlan: 2,
    });
    peticion.flush({ ...socio, matricula: null });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Cambios guardados.');
    http.verify();
  });
});
