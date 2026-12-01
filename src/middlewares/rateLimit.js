import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

/**
 * Limite global por IP para la API. En pruebas se desactiva para no interferir
 * con Supertest; en desarrollo y produccion se puede ajustar con el codigo.
 */
export const limitadorApi = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'DEMASIADAS_PETICIONES',
        'Se supero el limite de peticiones por minuto. Intenta de nuevo mas tarde.',
      ),
    );
  },
});

export const limitadorLogin = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'DEMASIADOS_INTENTOS_LOGIN',
        'Se supero el limite de intentos de inicio de sesion. Intenta de nuevo mas tarde.',
      ),
    );
  },
});

export const limitadorRegistro = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'DEMASIADOS_INTENTOS_REGISTRO',
        'Se supero el limite de registros. Intenta de nuevo mas tarde.',
      ),
    );
  },
});
