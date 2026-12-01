import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

export function requireInternalToken(req, _res, next) {
  const bearer = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  const token = req.get('x-internal-token') ?? bearer;
  if (!token || token !== env.INTERNAL_API_TOKEN) {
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
