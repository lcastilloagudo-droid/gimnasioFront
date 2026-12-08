import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { routes } from '../../app.routes';
import { AuthService } from '../../services/auth.service';

describe('Administración', () => {
  const api = environment.apiBaseUrl;
  const sesion = signal<ReturnType<AuthService['sesion']>>(null);
  let http: HttpTestingController;

  beforeEach(() => {
    sesion.set({
      token: 'token-de-prueba',
      tipo: 'Bearer',
      nomUsuario: 'cuenta',
      rol: 'ADMIN',
      idSocio: null,
      expiraEnSegundos: 3600,
      expiraEn: Date.now() + 60_000,
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { sesion } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it.each(['RECEPCION', 'SOCIO'] as const)('impide el acceso directo a %s', async (rol) => {
    sesion.update((actual) => actual && { ...actual, rol });
    await RouterTestingHarness.create('/admin/cuotas');
    expect(TestBed.inject(Router).url).toBe('/planes');
    http.expectOne(`${api}/planes`).flush([]);
    http.expectNone((req) => req.url.includes('/cuotas/generar'));
  });

  it('cambia el estado y actualiza la fila con la respuesta del servidor', async () => {
    const harness = await RouterTestingHarness.create('/admin/socios');
    http.expectOne(`${api}/planes`).flush([]);
    const socio = { id: 12, nombre: 'Nuria', apellidos: 'Castro', dni: '00000009D', activo: true };
    http.expectOne(`${api}/socios?page=0&size=10`).flush({
      content: [socio],
      number: 0,
      totalPages: 1,
      totalElements: 1,
    });
    harness.detectChanges();

    const fila = harness.routeNativeElement!.querySelector('li')!;
    expect(fila.querySelector('button')!.textContent).toContain('Desactivar');
    fila.querySelector('button')!.click();
    const cambio = http.expectOne(`${api}/socios/12/estado`);
    expect(cambio.request.method).toBe('PATCH');
    expect(cambio.request.body).toEqual({ activo: false });
    cambio.flush({ ...socio, activo: false });
    harness.detectChanges();
    expect(fila.textContent).toContain('Inactivo');
    expect(fila.querySelector('button')!.textContent).toContain('Activar');
  });

  it('espera confirmación antes de generar y muestra los dos recuentos', async () => {
    const harness = await RouterTestingHarness.create('/admin/cuotas');
    const pantalla = harness.routeNativeElement!;
    const mes = pantalla.querySelector<HTMLSelectElement>('#generacion-mes')!;
    mes.selectedIndex = 5;
    mes.dispatchEvent(new Event('change'));
    const anio = pantalla.querySelector<HTMLInputElement>('#generacion-anio')!;
    anio.value = '2090';
    anio.dispatchEvent(new Event('input'));
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    harness.detectChanges();
    http.expectNone((req) => req.url.endsWith('/cuotas/generar'));

    pantalla.querySelector<HTMLButtonElement>('section button')!.click();
    const generacion = http.expectOne(`${api}/cuotas/generar?mes=6&anio=2090`);
    expect(generacion.request.method).toBe('POST');
    expect(generacion.request.body).toBeNull();
    generacion.flush({ cuotasCreadas: 16, sociosDesactivados: 1 });
    harness.detectChanges();
    expect(pantalla.textContent).toContain('Cuotas creadas: 16. Socios desactivados: 1.');
  });

  it('consulta los ingresos para el año elegido', async () => {
    const harness = await RouterTestingHarness.create('/admin/ingresos');
    http.expectOne((req) => req.url === `${api}/informes/ingresos`).flush([]);
    harness.detectChanges();

    const pantalla = harness.routeNativeElement!;
    const anio = pantalla.querySelector<HTMLInputElement>('#ingresos-anio')!;
    anio.value = '2025';
    anio.dispatchEvent(new Event('input'));
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    http
      .expectOne(`${api}/informes/ingresos?anio=2025`)
      .flush([{ mes: 7, nombrePlan: 'PREMIUM', total: 125 }]);
    harness.detectChanges();
    expect(pantalla.textContent).toContain('Julio');
    expect(pantalla.textContent).toContain('PREMIUM');
    expect(pantalla.textContent).toContain('125');
  });
});
