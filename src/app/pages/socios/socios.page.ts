import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, finalize, map, of, startWith, Subject, switchMap } from 'rxjs';
import { Plan } from '../../models/plan';
import { FiltrosSocios, PaginaSocios, Socio } from '../../models/socio';
import { AuthService } from '../../services/auth.service';
import { PlanService } from '../../services/plan.service';
import { SocioService } from '../../services/socio.service';

type Consulta = { filtros: FiltrosSocios; page: number };
type EstadoPlanes = { tipo: 'cargando' | 'error' } | { tipo: 'listo'; planes: Plan[] };
type EstadoSocios =
  { tipo: 'cargando' } | { tipo: 'error' } | { tipo: 'listo'; pagina: PaginaSocios };

@Component({
  imports: [RouterLink],
  templateUrl: './socios.page.html',
})
export class SociosPage {
  private readonly servicio = inject(SocioService);
  private readonly planService = inject(PlanService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panelVinculacion');
  private readonly consultas = new Subject<Consulta>();
  private consulta: Consulta = { filtros: {}, page: 0 };
  private caducidad?: ReturnType<typeof setTimeout>;
  protected readonly estado = signal<EstadoSocios>({ tipo: 'cargando' });
  protected readonly estadoPlanes = signal<EstadoPlanes>({ tipo: 'cargando' });
  protected readonly errorFechas = signal(false);
  protected readonly seleccionado = signal<Socio | null>(null);
  protected readonly emitiendo = signal(false);
  protected readonly codigo = signal<{ valor: string; minutos: number } | null>(null);
  protected readonly errorCodigo = signal('');
  protected readonly avisoCopia = signal('');
  protected readonly administrarEstado =
    inject(ActivatedRoute).snapshot.data['administrarEstado'] === true;
  protected readonly cambiandoEstado = signal(false);
  protected readonly avisoEstado = signal<{ error: boolean; texto: string } | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.caducidad));
    effect(() => {
      if (!this.auth.sesion()) void this.router.navigateByUrl('/login');
    });
    this.consultas
      .pipe(
        startWith(this.consulta),
        switchMap(({ filtros, page }) => {
          this.estado.set({ tipo: 'cargando' });
          return this.servicio.listar(filtros, page).pipe(
            map((pagina): EstadoSocios => ({ tipo: 'listo', pagina })),
            catchError(() => of<EstadoSocios>({ tipo: 'error' })),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((estado) => this.estado.set(estado));
    this.cargarPlanes();
  }

  protected cargarPlanes(): void {
    this.estadoPlanes.set({ tipo: 'cargando' });
    this.planService
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (planes) => this.estadoPlanes.set({ tipo: 'listo', planes }),
        error: () => this.estadoPlanes.set({ tipo: 'error' }),
      });
  }

  protected buscar(
    texto: string,
    estado: string,
    plan: string,
    desde: string,
    hasta: string,
  ): void {
    if (this.emitiendo() || this.cambiandoEstado()) return;
    const rangoInvalido = !!desde && !!hasta && desde > hasta;
    this.errorFechas.set(rangoInvalido);
    if (rangoInvalido) return;

    this.consulta = {
      filtros: {
        texto: texto.trim(),
        activo: estado === '' ? undefined : estado === 'true',
        idPlan: plan === '' ? undefined : Number(plan),
        fechaAltaDesde: desde,
        fechaAltaHasta: hasta,
      },
      page: 0,
    };
    this.cargarPagina(0);
  }

  protected cargarPagina(page = this.consulta.page): void {
    if (this.emitiendo() || this.cambiandoEstado()) return;
    this.cerrarVinculacion();
    this.avisoEstado.set(null);
    this.consulta = { ...this.consulta, page };
    this.consultas.next(this.consulta);
  }

  protected cambiarEstado(socio: Socio): void {
    if (!this.administrarEstado || this.auth.sesion()?.rol !== 'ADMIN' || this.cambiandoEstado())
      return;

    this.avisoEstado.set(null);
    this.cambiandoEstado.set(true);
    this.servicio
      .cambiarEstado(socio.id, !socio.activo)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cambiandoEstado.set(false)),
      )
      .subscribe({
        next: (actualizado) => {
          if (this.consulta.filtros.activo !== undefined) {
            this.consulta = { ...this.consulta, page: 0 };
            this.consultas.next(this.consulta);
          } else {
            this.estado.update((resultado) =>
              resultado.tipo === 'listo'
                ? {
                    ...resultado,
                    pagina: {
                      ...resultado.pagina,
                      content: resultado.pagina.content.map((fila) =>
                        fila.id === actualizado.id ? actualizado : fila,
                      ),
                    },
                  }
                : resultado,
            );
          }
          this.avisoEstado.set({
            error: false,
            texto: `${actualizado.nombre} ${actualizado.apellidos}: ${actualizado.activo ? 'activo' : 'inactivo'}.`,
          });
        },
        error: (error: unknown) => {
          const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
          this.avisoEstado.set({
            error: true,
            texto:
              typeof detalle === 'string' ? detalle : 'No se pudo cambiar el estado del socio.',
          });
        },
      });
  }

  protected seleccionar(socio: Socio): void {
    if (this.emitiendo()) return;
    this.cerrarVinculacion();
    this.seleccionado.set(socio);
    afterNextRender(() => this.panel()?.nativeElement.focus(), { injector: this.injector });
  }

  protected cerrarVinculacion(): void {
    clearTimeout(this.caducidad);
    this.seleccionado.set(null);
    this.codigo.set(null);
    this.errorCodigo.set('');
    this.avisoCopia.set('');
  }

  protected emitir(): void {
    const socio = this.seleccionado();
    if (!socio || this.emitiendo() || this.codigo()) return;

    this.errorCodigo.set('');
    this.emitiendo.set(true);
    this.servicio
      .emitirCodigo(socio.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.emitiendo.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.codigo.set({
            valor: respuesta.codigoVinculacion,
            minutos: Math.ceil(respuesta.expiraEnSegundos / 60),
          });
          this.caducidad = setTimeout(() => {
            this.codigo.set(null);
            this.avisoCopia.set('');
            this.errorCodigo.set('El código ha caducado. Puedes emitir uno nuevo.');
          }, respuesta.expiraEnSegundos * 1000);
        },
        error: (error: unknown) => {
          const detalle = error instanceof HttpErrorResponse ? error.error?.detail : null;
          this.errorCodigo.set(
            typeof detalle === 'string' ? detalle : 'No se pudo emitir el código.',
          );
        },
      });
  }

  protected async copiar(): Promise<void> {
    const codigo = this.codigo();
    if (!codigo) return;
    try {
      await navigator.clipboard.writeText(codigo.valor);
      if (this.codigo() === codigo) this.avisoCopia.set('Código copiado.');
    } catch {
      if (this.codigo() === codigo) this.avisoCopia.set('Selecciona el código para copiarlo.');
    }
  }
}
