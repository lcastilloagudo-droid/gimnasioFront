import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  GeneracionCuotasResponse,
  PaginaCuotas,
  PagoCuotaRequest,
  PeriodoCuotas,
  SocioMoroso,
} from '../models/cuota';

@Injectable({ providedIn: 'root' })
export class CuotaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/cuotas`;

  pendientes({ mes, anio }: PeriodoCuotas) {
    return this.http.get<SocioMoroso[]>(`${this.url}/pendientes`, { params: { mes, anio } });
  }

  pagar(datos: PagoCuotaRequest) {
    return this.http.post<unknown>(`${this.url}/pagar`, datos);
  }

  generar({ mes, anio }: PeriodoCuotas) {
    return this.http.post<GeneracionCuotasResponse>(`${this.url}/generar`, null, {
      params: { mes, anio },
    });
  }

  historial(idSocio: number, page: number) {
    return this.http.get<PaginaCuotas>(`${environment.apiBaseUrl}/socios/${idSocio}/cuotas`, {
      params: { page, size: 10 },
    });
  }
}
