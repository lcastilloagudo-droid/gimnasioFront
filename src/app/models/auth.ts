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
  idSocio: number | null;
}

export interface RegistroRequest extends LoginRequest {
  dni: string;
  codigoVinculacion: string;
}

export interface UsuarioResponse {
  id: number;
  nomUsuario: string;
  idSocio: number;
  rol: Rol;
}
