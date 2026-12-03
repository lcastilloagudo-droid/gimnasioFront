export function dniValido(dni: string): boolean {
  return (
    /^[0-9]{8}[A-Z]$/.test(dni) &&
    'TRWAGMYFPDXBNJZSQVHLCKE'[Number(dni.slice(0, 8)) % 23] === dni[8]
  );
}
