import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Hash canonico del articulo: SHA-256(titulo|problema|sintomas|causa|solucion).
 * Debe coincidir con el que usa el Flujo 1 de n8n para omitir reindexaciones.
 */
export function hashArticulo({ titulo, problema, sintomas, causa, solucion }) {
  const contenido = [titulo, problema, sintomas, causa, solucion]
    .map((valor) => String(valor ?? '').trim())
    .join('|');
  return createHash('sha256').update(contenido, 'utf8').digest('hex');
}

/**
 * Hash de contrasena con bcrypt. El costo se configura con BCRYPT_ROUNDS y el
 * resultado incluye la sal en el propio hash (formato $2b$...).
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, env.BCRYPT_ROUNDS);
}

/**
 * Compara una contrasena con un hash bcrypt almacenado. Devuelve false ante
 * hashes invalidos o de otro algoritmo, sin lanzar excepciones al controlador.
 */
export async function verifyPassword(password, hashAlmacenado) {
  if (typeof hashAlmacenado !== 'string' || !hashAlmacenado.startsWith('$2')) {
    return false;
  }
  try {
    return await bcrypt.compare(password, hashAlmacenado);
  } catch {
    return false;
  }
}
