import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';

const ORDEN_NIVEL = { error: 0, warn: 1, info: 2, http: 3, debug: 4 };

function nivelDe(statusCode) {
  if (statusCode >= 500) return 'error';
  if (statusCode >= 400) return 'warn';
  return 'info';
}

/**
 * Logger HTTP propio: metodo, ruta, estado, duracion e identificador de
 * correlacion. Sustituye al formateador externo sin acoplar la app a el.
 */
export function requestLogger(req, res, next) {
  if (env.NODE_ENV === 'test') return next();

  const recibido = req.get('x-request-id');
  const requestId =
    recibido && /^[A-Za-z0-9._:-]{1,128}$/.test(recibido)
      ? recibido
      : randomUUID();
  res.locals.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  const inicio = process.hrtime.bigint();
  res.on('finish', () => {
    const duracionMs = Number(process.hrtime.bigint() - inicio) / 1e6;
    const nivel = nivelDe(res.statusCode);
    if (ORDEN_NIVEL[nivel] <= ORDEN_NIVEL[env.LOG_LEVEL]) {
      console.log(
        `[${new Date().toISOString()}] ${nivel.toUpperCase()} ` +
          `${req.method} ${req.originalUrl} ${res.statusCode} ` +
          `${duracionMs.toFixed(1)}ms id=${requestId}`,
      );
    }
  });

  return next();
}
