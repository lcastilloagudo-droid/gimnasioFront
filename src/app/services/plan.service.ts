import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { Plan } from '../models/plan';

@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly http = inject(HttpClient);

  listar() {
    return this.http.get<Plan[]>(`${environment.apiBaseUrl}/planes`);
  }
}
