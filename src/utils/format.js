export function toIso(value) {
  if (value === null || value === undefined) return null;
  const fecha = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(fecha.getTime())) return null;
  return fecha.toISOString();
}

export function toNumber(value, defaultValue = 0) {
  if (value === null || value === undefined || value === '') return defaultValue;
  const numero = Number(value);
  return Number.isFinite(numero) ? numero : defaultValue;
}

export function redondear(value, decimales = 2) {
  const numero = toNumber(value, 0);
  const factor = 10 ** decimales;
  return Math.round(numero * factor) / factor;
}

export function inicioDelDia(fecha) {
  return new Date(`${fecha}T00:00:00.000Z`);
}

export function finDelDia(fecha) {
  return new Date(`${fecha}T23:59:59.999Z`);
}
