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
