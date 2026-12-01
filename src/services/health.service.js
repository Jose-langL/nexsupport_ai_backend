import { verificarConexion } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

export async function estadoSalud() {
  try {
    await verificarConexion();
  } catch (error) {
    throw AppError.serviceUnavailable(
      'DB_NO_DISPONIBLE',
      'La base de datos no responde.',
      env.NODE_ENV === 'production' ? undefined : { causa: error.message },
    );
  }

  return {
    status: 'ok',
    database: 'ok',
    uptimeSegundos: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}
