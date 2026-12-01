import { body } from 'express-validator';

export const consultarAsistenteSchema = [
  body('incidenteId')
    .isInt({ min: 1 })
    .withMessage('incidenteId debe ser un entero positivo.')
    .toInt(),
  // No se recorta aqui: el servicio distingue una descripcion vacia (400
  // DESCRIPCION_VACIA) de un body que no cumple el tipo o el maximo.
  body('descripcion')
    .isString()
    .withMessage('La descripcion es obligatoria.')
    .isLength({ max: 2000 })
    .withMessage('La descripcion no puede superar 2000 caracteres.'),
  body('usuarioId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('usuarioId debe ser un entero positivo.')
    .toInt(),
];

export const calificarRespuestaSchema = [
  body('puntuacion')
    .custom(
      (valor) =>
        typeof valor === 'number' &&
        Number.isInteger(valor) &&
        valor >= 1 &&
        valor <= 5,
    )
    .withMessage('La puntuacion debe ser un entero entre 1 y 5.'),
  body('comentario')
    .optional({ nullable: true })
    .isString()
    .withMessage('El comentario debe ser texto.')
    .trim()
    .isLength({ max: 500 })
    .withMessage('El comentario no puede superar 500 caracteres.'),
  body('usuarioId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('usuarioId debe ser un entero positivo.')
    .toInt(),
];
