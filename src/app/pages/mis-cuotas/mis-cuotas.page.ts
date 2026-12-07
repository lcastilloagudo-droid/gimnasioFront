import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { PaginaCuotas } from '../../models/cuota';
import { AuthService } from '../../services/auth.service';
import { CuotaService } from '../../services/cuota.service';

type EstadoHistorial =
  | { tipo: 'cargando' | 'sin-sesion' }
  | { tipo: 'error'; numero: number }
  | { tipo: 'listo'; pagina: PaginaCuotas };

@Component({
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './mis-cuotas.page.html',
})
export class MisCuotasPage {
  private readonly auth = inject(AuthService);
  private readonly cuotas = inject(CuotaService);
  protected readonly consultarPagina = new Subject<number>();

  protected readonly estado = toSignal(
    toObservable(this.auth.idSocio).pipe(
      switchMap((id) =>
        id === null
          ? of<EstadoHistorial>({ tipo: 'sin-sesion' })
          : this.consultarPagina.pipe(
              startWith(0),
              switchMap((numero) =>
                this.cuotas.historial(id, numero).pipe(
                  map((pagina): EstadoHistorial => ({ tipo: 'listo', pagina })),
                  catchError(() => of<EstadoHistorial>({ tipo: 'error', numero })),
                  startWith<EstadoHistorial>({ tipo: 'cargando' }),
                ),
              ),
            ),
      ),
    ),
    { initialValue: { tipo: 'cargando' } as EstadoHistorial },
  );
}
