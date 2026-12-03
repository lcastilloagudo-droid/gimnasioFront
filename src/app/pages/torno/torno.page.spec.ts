import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { TornoPage } from './torno.page';

describe('TornoPage', () => {
  const url = `${environment.apiBaseUrl}/accesos`;

  it('muestra la denegación y refresca el aforo al registrar y periódicamente', async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [TornoPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { sesion: signal({ rol: 'RECEPCION' }) } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(TornoPage);

    try {
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(0);
      http.expectOne(`${url}/aforo`).flush({ personasDentro: 3, aforoMaximo: 150 });

      const pantalla = fixture.nativeElement as HTMLElement;
      const dni = pantalla.querySelector<HTMLInputElement>('#dni-torno')!;
      dni.value = '00000002w';
      dni.dispatchEvent(new Event('input'));
      pantalla.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));

      const registro = http.expectOne(`${url}/entrada`);
      expect(registro.request.method).toBe('POST');
      expect(registro.request.body).toEqual({ dni: '00000002W' });
      registro.flush({ resultado: 'DENEGADO', motivoDenegacion: 'CUOTA_PENDIENTE' });

      http.expectOne(`${url}/aforo`).flush({ personasDentro: 3, aforoMaximo: 150 });
      fixture.detectChanges();
      expect(pantalla.textContent).toContain('El socio tiene pendiente la cuota del mes.');
      expect(pantalla.textContent).toContain('3 de 150 personas');

      await vi.advanceTimersByTimeAsync(10_000);
      http.expectOne(`${url}/aforo`).flush({ personasDentro: 4, aforoMaximo: 150 });
      fixture.detectChanges();
      expect(pantalla.textContent).toContain('4 de 150 personas');
      http.verify();
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });
});
