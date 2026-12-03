import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Actividad, Reserva } from '../models/actividad';

@Injectable({ providedIn: 'root' })
export class ActividadService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/actividades`;

  listar(fecha: string) {
    return this.http.get<Actividad[]>(this.url, { params: { fecha } });
  }

  reservar(idActividad: number) {
    return this.http.post<Reserva>(`${this.url}/${idActividad}/reservas`, null);
  }
}
