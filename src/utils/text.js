export function textoLimpio(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export function textoONull(value) {
  const texto = textoLimpio(value);
  return texto === '' ? null : texto;
}
