import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Actividad } from '../../models/actividad';
import { AuthService } from '../../services/auth.service';
import { ActividadesPage } from './actividades.page';

describe('ActividadesPage', () => {
  const url = `${environment.apiBaseUrl}/actividades`;
  const actividad: Actividad = {
    id: 7,
    nombre: 'Yoga',
    fechaHora: '2090-06-02T18:30:00',
    duracion: 45,
    monitor: 'Ana López',
    sala: 'Sala A',
    plazasLibres: 2,
    aforoMax: 10,
  };
  const sesion = signal<{ rol: 'SOCIO' } | null>(null);

  beforeEach(() => {
    sesion.set(null);
    TestBed.configureTestingModule({
      imports: [ActividadesPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { sesion } },
      ],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('carga la agenda por fecha y permite consultarla sin iniciar sesión', () => {
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ActividadesPage);
    fixture.detectChanges();
    http.expectOne((req) => req.url === url && !!req.params.get('fecha')).flush([actividad]);
    fixture.detectChanges();
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).toContain('Yoga');
    expect(pantalla.textContent).toContain('Inicia sesión');

    const fecha = pantalla.querySelector<HTMLInputElement>('#dia-actividades')!;
    fecha.value = '2090-06-02';
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    http.expectOne(`${url}?fecha=2090-06-02`).flush([]);
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('No hay actividades programadas');
  });

  it('reserva sin enviar el identificador de socio y vuelve a consultar las plazas', () => {
    sesion.set({ rol: 'SOCIO' });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ActividadesPage);
    fixture.detectChanges();
    http.expectOne((req) => req.url === url).flush([actividad]);
    fixture.detectChanges();
    const pantalla = fixture.nativeElement as HTMLElement;
    pantalla.querySelector<HTMLButtonElement>('li button')!.click();

    const reserva = http.expectOne(`${url}/7/reservas`);
    expect(reserva.request.method).toBe('POST');
    expect(reserva.request.body).toBeNull();
    reserva.flush({ id: 1, idActividad: 7, estado: 'ACTIVA' });
    http.expectOne((req) => req.url === url).flush([{ ...actividad, plazasLibres: 1 }]);
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Reserva confirmada para Yoga.');
    expect(pantalla.querySelector('li button')).toBeNull();
  });
});
