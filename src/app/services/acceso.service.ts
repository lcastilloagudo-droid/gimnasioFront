import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { AccesoRequest, AccesoResponse, AforoResponse } from '../models/acceso';

@Injectable({ providedIn: 'root' })
export class AccesoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/accesos`;

  aforo() {
    return this.http.get<AforoResponse>(`${this.url}/aforo`);
  }

  registrar(operacion: 'entrada' | 'salida', datos: AccesoRequest) {
    return this.http.post<AccesoResponse>(`${this.url}/${operacion}`, datos);
  }
}
