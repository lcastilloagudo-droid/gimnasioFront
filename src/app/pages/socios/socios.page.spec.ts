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
    http.expectOne(`${environment.apiBaseUrl}/planes`).flush([]);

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

  it('combina los filtros, conserva el estado inactivo al paginar y permite limpiarlos', () => {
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
    const api = environment.apiBaseUrl;
    const fixture = TestBed.createComponent(SociosPage);
    fixture.detectChanges();
    const vacia = { content: [], number: 0, totalPages: 0 };
    http.expectOne(`${api}/socios?page=0&size=10`).flush(vacia);
    http.expectOne(`${api}/planes`).flush([{ id: 2, nombre: 'Premium' }]);
    fixture.detectChanges();

    const pantalla = fixture.nativeElement as HTMLElement;
    const form = pantalla.querySelector('form')!;
    const enviar = () => form.dispatchEvent(new Event('submit', { cancelable: true }));
    pantalla.querySelector<HTMLInputElement>('#buscar-socio')!.value = ' Alba ';
    pantalla.querySelector<HTMLSelectElement>('#estado-socio')!.value = 'false';
    pantalla.querySelector<HTMLSelectElement>('#plan-socio')!.value = '2';
    const desde = pantalla.querySelector<HTMLInputElement>('#alta-desde')!;
    const hasta = pantalla.querySelector<HTMLInputElement>('#alta-hasta')!;
    desde.value = '2026-03-01';
    hasta.value = '2026-02-01';
    enviar();
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('La fecha de alta inicial no puede ser posterior');
    http.expectNone((req) => req.url === `${api}/socios`);

    hasta.value = '2026-04-01';
    enviar();
    const filtros =
      '&size=10&texto=Alba&activo=false&idPlan=2&fechaAltaDesde=2026-03-01&fechaAltaHasta=2026-04-01';
    http.expectOne(`${api}/socios?page=0${filtros}`).flush({
      content: [{ id: 11, nombre: 'Alba', apellidos: 'Pérez', activo: false }],
      number: 0,
      totalPages: 2,
    });
    fixture.detectChanges();
    pantalla.querySelectorAll<HTMLButtonElement>('nav button')[1].click();
    http.expectOne(`${api}/socios?page=1${filtros}`).flush(vacia);
    form.reset();
    http.expectOne(`${api}/socios?page=0&size=10`).flush(vacia);
    expect(desde.value).toBe('');
    http.verify();
  });
});
