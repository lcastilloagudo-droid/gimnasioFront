import { Plan } from './plan';

export interface Socio {
  id: number;
  dni: string;
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string | null;
  fechaAlta: string;
  activo: boolean;
  matricula: string | null;
  plan: Plan | null;
}

export interface PaginaSocios {
  content: Socio[];
  number: number;
  totalPages: number;
  totalElements: number;
}

export interface FiltrosSocios {
  texto?: string;
  activo?: boolean;
  idPlan?: number;
  fechaAltaDesde?: string;
  fechaAltaHasta?: string;
}

export interface VinculacionResponse {
  codigoVinculacion: string;
  expiraEnSegundos: number;
}

export interface AltaSocioRequest {
  dni: string;
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string | null;
  matricula: string | null;
  idPlan: number | null;
}

export type ActualizarSocioRequest = Pick<
  AltaSocioRequest,
  'email' | 'telefono' | 'matricula' | 'idPlan'
>;
