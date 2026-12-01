import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { LoginRequest, TokenResponse } from '../models/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(credenciales: LoginRequest) {
    return this.http.post<TokenResponse>(`${environment.apiBaseUrl}/auth/login`, credenciales);
  }
}
