import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { MiFichaPage } from '../mi-ficha/mi-ficha.page';
import { MisCuotasPage } from './mis-cuotas.page';

describe('Área del socio', () => {
  const ruta = `${environment.apiBaseUrl}/socios/12`;
  const idSocio = signal<number | null>(null);
  let http: HttpTestingController;

  beforeEach(() => {
    idSocio.set(12);
    TestBed.configureTestingModule({
      imports: [MiFichaPage, MisCuotasPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { idSocio } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carga la ficha de la sesión y la retira al cerrar sesión', () => {
    const fixture = TestBed.createComponent(MiFichaPage);
    fixture.detectChanges();
    http
      .expectOne(ruta)
      .flush({ nombre: 'Nuria', apellidos: 'Castro', fechaAlta: '2026-01-03', activo: true });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nuria Castro');

    idSocio.set(null);
    fixture.detectChanges();
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).not.toContain('Nuria Castro');
    expect(pantalla.textContent).toContain('Inicia sesión');
  });

  it('solicita al servidor la siguiente página del historial del socio de la sesión', () => {
    const fixture = TestBed.createComponent(MisCuotasPage);
    fixture.detectChanges();
    const cuota = {
      id: 8,
      mes: 11,
      anio: 2026,
      importe: 50,
      estado: 'PAGADA',
      fechaPago: '2026-11-02',
    };
    http.expectOne(`${ruta}/cuotas?page=0&size=10`).flush({
      content: [cuota],
      number: 0,
      totalPages: 2,
      totalElements: 11,
    });
    fixture.detectChanges();

    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).toContain('Página 1 de 2');
    expect(pantalla.textContent).toContain('02/11/2026');
    pantalla.querySelectorAll<HTMLButtonElement>('nav button')[1].click();
    http.expectOne(`${ruta}/cuotas?page=1&size=10`).flush({
      content: [{ ...cuota, id: 9, mes: 10 }],
      number: 1,
      totalPages: 2,
      totalElements: 11,
    });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Página 2 de 2');
    expect(pantalla.textContent).toContain('10/2026');
    expect(pantalla.querySelectorAll<HTMLButtonElement>('nav button')[1].disabled).toBe(true);
  });
});
