import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

function traducirErrorPostgres(error) {
  switch (error.code) {
    case '23505':
      return AppError.conflict(
        'REGISTRO_DUPLICADO',
        'Ya existe un registro con los mismos datos unicos.',
        { constraint: error.constraint },
      );
    case '23503':
      return AppError.conflict(
        'REFERENCIA_INVALIDA',
        'El registro referencia una entidad que no existe.',
        { constraint: error.constraint },
      );
    case '23514':
    case '22P02':
      return AppError.badRequest(
        'VALIDACION_FALLIDA',
        'Los datos no cumplen las restricciones de la base de datos.',
        { constraint: error.constraint ?? null },
      );
    default:
      return null;
  }
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let estado = 500;
  let code = 'ERROR_INTERNO';
  let message = 'Ocurrio un error interno.';
  let details;

  if (error instanceof AppError) {
    estado = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error?.type === 'entity.parse.failed') {
    estado = 400;
    code = 'JSON_INVALIDO';
    message = 'El cuerpo de la peticion no es JSON valido.';
  } else if (error?.type === 'entity.too.large') {
    estado = 413;
    code = 'CUERPO_DEMASIADO_GRANDE';
    message = 'El cuerpo de la peticion supera el limite de 1 MB.';
  } else {
    const traducido = traducirErrorPostgres(error);
    if (traducido) {
      estado = traducido.statusCode;
      code = traducido.code;
      message = traducido.message;
      details = traducido.details;
    }
  }

  if (estado >= 500) {
    console.error(`[${code}] ${message}`, env.NODE_ENV === 'production' ? '' : error);
    if (
      env.NODE_ENV !== 'production' &&
      details === undefined &&
      !(error instanceof AppError)
    ) {
      details = { causa: error?.message ?? 'Error desconocido' };
    }
  }

  const cuerpo = { code, message };
  if (details !== undefined) cuerpo.details = details;

  res.status(estado).json({ error: cuerpo });
}
