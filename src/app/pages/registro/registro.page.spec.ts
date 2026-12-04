import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { RegistroPage } from './registro.page';

describe('RegistroPage', () => {
  it('avisa de la letra incorrecta y del código vacío en el mismo envío', () => {
    TestBed.configureTestingModule({
      imports: [RegistroPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(RegistroPage);
    fixture.detectChanges();
    const pantalla = fixture.nativeElement as HTMLElement;
    const dni = pantalla.querySelector<HTMLInputElement>('#registro-dni')!;
    dni.value = '12345678m';
    dni.dispatchEvent(new Event('input'));
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    expect(pantalla.querySelector('#error-registro-dni')?.textContent).toContain(
      'La letra de control no coincide',
    );
    expect(pantalla.querySelector('#error-registro-codigo')?.textContent).toContain(
      'Introduce el código de vinculación',
    );
    http.expectNone(`${environment.apiBaseUrl}/auth/registro`);

    dni.value = '12345678z';
    dni.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(pantalla.querySelector('#error-registro-dni')).toBeNull();
    expect(pantalla.querySelector('#error-registro-codigo')).not.toBeNull();
    http.verify();
  });

  it('envía el código al backend y permite volver al login tras crear la cuenta', () => {
    TestBed.configureTestingModule({
      imports: [RegistroPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(RegistroPage);
    fixture.detectChanges();
    const pantalla = fixture.nativeElement as HTMLElement;

    for (const [id, valor] of Object.entries({
      dni: '00000011b',
      codigo: '  codigo-de-prueba  ',
      usuario: '  socio11  ',
      password: 'clave-de-prueba',
    })) {
      const campo = pantalla.querySelector<HTMLInputElement>(`#registro-${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    }
    const formulario = pantalla.querySelector('form')!;
    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    const peticion = http.expectOne(`${environment.apiBaseUrl}/auth/registro`);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      dni: '00000011B',
      codigoVinculacion: 'codigo-de-prueba',
      nomUsuario: 'socio11',
      password: 'clave-de-prueba',
    });

    peticion.flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Pide uno nuevo en recepción.');

    formulario.dispatchEvent(new Event('submit', { cancelable: true }));
    http.expectOne(`${environment.apiBaseUrl}/auth/registro`).flush({
      id: 20,
      nomUsuario: 'socio11',
      idSocio: 11,
      rol: 'SOCIO',
    });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Cuenta creada para socio11.');
    expect(pantalla.querySelector('form')).toBeNull();
    http.verify();
  });
});
