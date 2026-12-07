import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { Socio } from '../../models/socio';
import { AuthService } from '../../services/auth.service';
import { SocioService } from '../../services/socio.service';

type EstadoFicha = { tipo: 'cargando' | 'error' | 'sin-sesion' } | { tipo: 'listo'; socio: Socio };

@Component({
  imports: [DatePipe, RouterLink],
  templateUrl: './mi-ficha.page.html',
})
export class MiFichaPage {
  private readonly auth = inject(AuthService);
  private readonly socios = inject(SocioService);
  protected readonly recargar = new Subject<void>();

  protected readonly estado = toSignal(
    toObservable(this.auth.idSocio).pipe(
      switchMap((id) =>
        id === null
          ? of<EstadoFicha>({ tipo: 'sin-sesion' })
          : this.recargar.pipe(
              startWith(undefined),
              switchMap(() =>
                this.socios.obtener(id).pipe(
                  map((socio): EstadoFicha => ({ tipo: 'listo', socio })),
                  catchError(() => of<EstadoFicha>({ tipo: 'error' })),
                  startWith<EstadoFicha>({ tipo: 'cargando' }),
                ),
              ),
            ),
      ),
    ),
    { initialValue: { tipo: 'cargando' } as EstadoFicha },
  );
}
