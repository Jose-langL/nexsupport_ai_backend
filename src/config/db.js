import postgres from 'postgres';
import { env } from './env.js';

/**
 * Instancia unica del driver postgres (Postgres.js).
 * Las consultas siempre se construyen con SQL parametrizado.
 */
export const sql = postgres(env.DATABASE_URL, {
  max: env.DB_POOL_MAX,
  idle_timeout: 20,
  connect_timeout: 10,
  onnotice: () => {},
});

export async function verificarConexion() {
  await sql`SELECT 1`;
  return true;
}

export async function cerrarConexion() {
  await sql.end({ timeout: 5 });
}

export default sql;
