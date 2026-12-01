import { AppError } from '../errors/AppError.js';

export function notFound(req, _res, next) {
  next(
    new AppError(
      404,
      'RUTA_NO_ENCONTRADA',
      `La ruta ${req.method} ${req.originalUrl} no existe.`,
    ),
  );
}
