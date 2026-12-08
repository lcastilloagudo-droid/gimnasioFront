import { PeriodoCuotas } from '../models/cuota';

const fechaMadrid = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  month: 'numeric',
  year: 'numeric',
});

export const meses = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function periodoActual(): PeriodoCuotas {
  const partes = fechaMadrid.formatToParts(new Date());
  return {
    mes: Number(partes.find(({ type }) => type === 'month')?.value),
    anio: Number(partes.find(({ type }) => type === 'year')?.value),
  };
}
