export interface Plan {
  id: number;
  nombre: string;
  tipo: 'BASICO' | 'PREMIUM';
  precioMensual: number;
}
