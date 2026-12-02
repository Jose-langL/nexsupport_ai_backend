import { timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

function coincideToken(token) {
  if (typeof token !== 'string') return false;
  const recibido = Buffer.from(token, 'utf8');
  const esperado = Buffer.from(env.INTERNAL_API_TOKEN, 'utf8');
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

export function requireInternalToken(req, _res, next) {
  const bearer = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  const token = req.get('x-internal-token') ?? bearer;
  if (!coincideToken(token)) {
    return next(
      new AppError(
        401,
        'TOKEN_INTERNO_INVALIDO',
        'El token interno es obligatorio o no es valido.',
      ),
    );
  }
  return next();
}
