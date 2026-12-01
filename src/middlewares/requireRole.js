import { AppError } from '../errors/AppError.js';

/**
 * Autoriza por rol despues de requireAuth. Se aplica a operaciones de
 * administracion de cuentas y catalogos.
 */
export function requireRole(...roles) {
  return function verificarRol(req, _res, next) {
    if (!req.usuario) {
      return next(
        AppError.unauthorized(
          'NO_AUTENTICADO',
          'Debes iniciar sesion para usar este recurso.',
        ),
      );
    }
    if (!roles.includes(req.usuario.rol)) {
      return next(
        AppError.forbidden(
          'ACCESO_DENEGADO',
          'No tienes permisos para realizar esta operacion.',
        ),
      );
    }
    return next();
  };
}
