import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  ActualizarSocioRequest,
  AltaSocioRequest,
  FiltrosSocios,
  PaginaSocios,
  Socio,
  VinculacionResponse,
} from '../models/socio';

@Injectable({ providedIn: 'root' })
export class SocioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/socios`;

  listar(filtros: FiltrosSocios, page: number) {
    return this.http.get<PaginaSocios>(this.url, {
      params: {
        page,
        size: 10,
        ...(filtros.texto ? { texto: filtros.texto } : {}),
        ...(filtros.activo !== undefined ? { activo: filtros.activo } : {}),
        ...(filtros.idPlan !== undefined ? { idPlan: filtros.idPlan } : {}),
        ...(filtros.fechaAltaDesde ? { fechaAltaDesde: filtros.fechaAltaDesde } : {}),
        ...(filtros.fechaAltaHasta ? { fechaAltaHasta: filtros.fechaAltaHasta } : {}),
      },
    });
  }

  crear(datos: AltaSocioRequest) {
    return this.http.post<Socio>(this.url, datos);
  }

  obtener(id: number) {
    return this.http.get<Socio>(`${this.url}/${id}`);
  }

  actualizar(id: number, datos: ActualizarSocioRequest) {
    return this.http.put<Socio>(`${this.url}/${id}`, datos);
  }

  emitirCodigo(idSocio: number) {
    return this.http.post<VinculacionResponse>(`${this.url}/${idSocio}/vinculacion`, null);
  }

  cambiarEstado(idSocio: number, activo: boolean) {
    return this.http.patch<Socio>(`${this.url}/${idSocio}/estado`, { activo });
  }
}
