export interface Actividad {
  id: number;
  nombre: string;
  fechaHora: string;
  duracion: number;
  monitor: string;
  sala: string;
  aforoMax: number;
  plazasLibres: number;
}

export interface Reserva {
  id: number;
  idActividad: number;
  fechaReserva: string;
  estado: 'ACTIVA' | 'CANCELADA' | 'ASISTIDA';
}
