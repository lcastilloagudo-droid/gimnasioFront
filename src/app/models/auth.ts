export type Rol = 'ADMIN' | 'RECEPCION' | 'SOCIO';

export interface LoginRequest {
  nomUsuario: string;
  password: string;
}

export interface TokenResponse {
  token: string;
  tipo: 'Bearer';
  expiraEnSegundos: number;
  nomUsuario: string;
  rol: Rol;
}
