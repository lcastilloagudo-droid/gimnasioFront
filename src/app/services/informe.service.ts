import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { IngresoMensual } from '../models/informe';

@Injectable({ providedIn: 'root' })
export class InformeService {
  private readonly http = inject(HttpClient);

  ingresos(anio: number) {
    return this.http.get<IngresoMensual[]>(`${environment.apiBaseUrl}/informes/ingresos`, {
      params: { anio },
    });
  }
}
