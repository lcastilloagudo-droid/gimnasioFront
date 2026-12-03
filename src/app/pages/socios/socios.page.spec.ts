import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { SociosPage } from './socios.page';

describe('SociosPage', () => {
  it('filtra por DNI y solo emite tras confirmar la verificación de identidad', () => {
    TestBed.configureTestingModule({
      imports: [SociosPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { sesion: signal({ rol: 'RECEPCION' }) } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const url = `${environment.apiBaseUrl}/socios`;
    const fixture = TestBed.createComponent(SociosPage);
    fixture.detectChanges();
    http.expectOne(`${url}?page=0&size=10`).flush({ content: [], number: 0, totalPages: 0 });

    const pantalla = fixture.nativeElement as HTMLElement;
    pantalla.querySelector<HTMLInputElement>('#buscar-socio')!.value = '00000011B';
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    http.expectOne(`${url}?page=0&size=10&texto=00000011B`).flush({
      content: [{ id: 11, dni: '00000011B', nombre: 'Alba', apellidos: 'Pérez', activo: true }],
      number: 0,
      totalPages: 1,
    });
    fixture.detectChanges();
    pantalla.querySelector<HTMLButtonElement>('li button')!.click();
    fixture.detectChanges();
    const emision = `${url}/11/vinculacion`;
    http.expectNone(emision);
    expect(pantalla.textContent).toContain('Comprueba la identidad del socio');

    pantalla.querySelector<HTMLButtonElement>('section button')!.click();
    const peticion = http.expectOne(emision);
    expect(peticion.request.method).toBe('POST');
    peticion.flush({ codigoVinculacion: 'codigo-demo', expiraEnSegundos: 900 });
    fixture.detectChanges();
    expect(pantalla.querySelector<HTMLTextAreaElement>('#codigo-socio')?.value).toBe('codigo-demo');
    expect(pantalla.textContent).toContain('Caduca en 15 minutos');
    http.verify();
  });
});
