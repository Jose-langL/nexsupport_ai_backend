import { sql } from '../config/db.js';

/**
 * Une fragmentos SQL con AND sin usar sql.join (no disponible en Postgres.js 3).
 * Los fragmentos ya contienen valores parametrizados y nunca concatenan entrada
 * del usuario directamente.
 */
export function unirConAnd(partes) {
  if (!partes.length) return sql``;
  let fragmento = partes[0];
  for (let indice = 1; indice < partes.length; indice += 1) {
    fragmento = sql`${fragmento} AND ${partes[indice]}`;
  }
  return fragmento;
}
