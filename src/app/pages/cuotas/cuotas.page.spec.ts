import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SocioMoroso } from '../../models/cuota';
import { CuotasPage } from './cuotas.page';

describe('CuotasPage', () => {
  const url = `${environment.apiBaseUrl}/cuotas`;
  const cuota: SocioMoroso = {
    idSocio: 12,
    idCuota: 35,
    dni: '00000009D',
    nombre: 'Nuria',
    apellidos: 'Castro',
    importe: 50,
  };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CuotasPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('filtra por mes y año, cobra una vez y actualiza el mismo periodo', () => {
    const fixture = TestBed.createComponent(CuotasPage);
    fixture.detectChanges();
    http.expectOne((req) => req.url === `${url}/pendientes`).flush([]);
    fixture.detectChanges();

    const pantalla = fixture.nativeElement as HTMLElement;
    const mes = pantalla.querySelector<HTMLSelectElement>('#cuotas-mes')!;
    mes.selectedIndex = 5;
    mes.dispatchEvent(new Event('change'));
    const anio = pantalla.querySelector<HTMLInputElement>('#cuotas-anio')!;
    anio.value = '2090';
    anio.dispatchEvent(new Event('input'));
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    http.expectOne(`${url}/pendientes?mes=6&anio=2090`).flush([cuota]);
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Nuria Castro');

    const cobrar = pantalla.querySelector<HTMLButtonElement>('tbody button')!;
    cobrar.click();
    fixture.detectChanges();
    expect(cobrar.disabled).toBe(true);
    cobrar.click();
    const pago = http.expectOne(`${url}/pagar`);
    expect(pago.request.method).toBe('POST');
    expect(pago.request.body).toEqual({ idCuota: 35 });
    pago.flush({ id: 35, estado: 'PAGADA' });
    http.expectOne(`${url}/pendientes?mes=6&anio=2090`).flush([]);
    fixture.detectChanges();

    expect(pantalla.textContent).toContain('Pago registrado para Nuria Castro');
    expect(pantalla.textContent).toContain('No hay cuotas pendientes');
    expect(pantalla.querySelector('tbody button')).toBeNull();
  });

  it('refresca la lista si otra recepción ya cobró la cuota', () => {
    const fixture = TestBed.createComponent(CuotasPage);
    fixture.detectChanges();
    const inicial = http.expectOne((req) => req.url === `${url}/pendientes`);
    const urlPeriodo = inicial.request.urlWithParams;
    inicial.flush([cuota]);
    fixture.detectChanges();

    const pantalla = fixture.nativeElement as HTMLElement;
    pantalla.querySelector<HTMLButtonElement>('tbody button')!.click();
    http.expectOne(`${url}/pagar`).flush({}, { status: 409, statusText: 'Conflict' });
    http.expectOne(urlPeriodo).flush([]);
    fixture.detectChanges();

    expect(pantalla.textContent).toContain('La cuota ya estaba pagada');
    expect(pantalla.querySelector('tbody button')).toBeNull();
  });
});
