import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Plan } from '../../models/plan';
import { PlanService } from '../../services/plan.service';

type EstadoPlanes = { tipo: 'cargando' } | { tipo: 'error' } | { tipo: 'listo'; planes: Plan[] };

@Component({
  selector: 'app-planes',
  imports: [CurrencyPipe],
  templateUrl: './planes.page.html',
  styleUrl: './planes.page.css',
})
export class PlanesPage implements OnInit {
  private readonly servicio = inject(PlanService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly estado = signal<EstadoPlanes>({ tipo: 'cargando' });

  ngOnInit() {
    this.cargar();
  }

  protected cargar() {
    this.estado.set({ tipo: 'cargando' });
    this.servicio
      .listar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (planes) => this.estado.set({ tipo: 'listo', planes }),
        error: () => this.estado.set({ tipo: 'error' }),
      });
  }
}
