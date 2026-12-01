import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';
import {
  AUDIENCIA,
  EMISOR,
  obtenerUsuarioActivo,
} from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extraerBearer(req) {
  const cabecera = req.get('authorization');
  if (!cabecera) return null;
  const [esquema, token] = cabecera.split(/\s+/);
  if (!/^Bearer$/i.test(esquema ?? '') || !token) return null;
  return token;
}

/**
 * Exige un JWT valido en Authorization: Bearer <token>. Vuelve a consultar la
 * base para que un usuario o area desactivados pierdan el acceso de inmediato.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extraerBearer(req);
  if (!token) {
    throw AppError.unauthorized(
      'NO_AUTENTICADO',
      'Debes iniciar sesion para usar este recurso.',
    );
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: EMISOR,
      audience: AUDIENCIA,
    });
  } catch (error) {
    if (error?.name === 'TokenExpiredError') {
      throw AppError.unauthorized(
        'TOKEN_EXPIRADO',
        'La sesion expiro. Inicia sesion de nuevo.',
      );
    }
    throw AppError.unauthorized(
      'TOKEN_INVALIDO',
      'El token de acceso no es valido.',
    );
  }

  const id = Number(payload.sub);
  if (!Number.isInteger(id) || id < 1) {
    throw AppError.unauthorized(
      'TOKEN_INVALIDO',
      'El token de acceso no es valido.',
    );
  }

  const usuario = await obtenerUsuarioActivo(id);
  if (!usuario) {
    throw AppError.unauthorized(
      'USUARIO_INACTIVO',
      'La cuenta o su area ya no estan activas.',
    );
  }

  req.usuario = usuario;
  return next();
});
