export type MotivoDenegacion = 'INACTIVO' | 'CUOTA_PENDIENTE' | 'YA_DENTRO' | 'AFORO_COMPLETO';

export interface AccesoRequest {
  dni: string;
}

export interface AccesoResponse {
  id: number;
  resultado: 'PERMITIDO' | 'DENEGADO';
  motivoDenegacion: MotivoDenegacion | null;
  fechaHoraEntrada: string;
  fechaHoraSalida: string | null;
  integracion: {
    servicio: string;
    estado: 'OK' | 'NO_APLICA' | 'RECHAZADO' | 'NO_DISPONIBLE';
    detalle: string | null;
  } | null;
}

export interface AforoResponse {
  personasDentro: number;
  aforoMaximo: number;
}
