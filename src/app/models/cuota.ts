import { Plan } from './plan';

export interface Cuota {
  id: number;
  idSocio: number;
  plan: Plan | null;
  mes: number;
  anio: number;
  importe: number;
  estado: 'PENDIENTE' | 'PAGADA';
  fechaPago: string | null;
}

export interface PaginaCuotas {
  content: Cuota[];
  number: number;
  totalPages: number;
  totalElements: number;
}

export interface PeriodoCuotas {
  mes: number;
  anio: number;
}

export interface SocioMoroso {
  idSocio: number;
  dni: string;
  nombre: string;
  apellidos: string;
  idCuota: number;
  importe: number;
}

export interface PagoCuotaRequest {
  idCuota: number;
}

export interface GeneracionCuotasResponse {
  cuotasCreadas: number;
  sociosDesactivados: number;
}
