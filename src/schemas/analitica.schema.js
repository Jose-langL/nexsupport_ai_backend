import { query } from 'express-validator';
import { PRIORIDADES } from '../constants/domain.js';
import { fechaQuery, rangoFechasQuery } from './common.schema.js';

export const filtrosAnaliticaSchema = [
  fechaQuery('fechaInicio'),
  fechaQuery('fechaFin'),
  rangoFechasQuery(),
  query('categoriaId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('categoriaId debe ser un entero positivo.')
    .toInt(),
  query('prioridad')
    .optional()
    .isIn(PRIORIDADES)
    .withMessage(`La prioridad debe ser una de: ${PRIORIDADES.join(', ')}.`),
];
