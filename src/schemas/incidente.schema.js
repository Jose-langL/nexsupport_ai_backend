import { body, query } from 'express-validator';
import { ESTADOS_INCIDENTE, PRIORIDADES } from '../constants/domain.js';
import {
  fechaQuery,
  paginacionQuery,
  rangoFechasQuery,
} from './common.schema.js';

export const crearIncidenteSchema = [
  body('titulo')
    .isString()
    .withMessage('El titulo es obligatorio.')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('El titulo debe tener entre 5 y 200 caracteres.'),
  body('descripcion')
    .isString()
    .withMessage('La descripcion es obligatoria.')
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('La descripcion debe tener entre 10 y 5000 caracteres.'),
  body('categoriaId')
    .isInt({ min: 1 })
    .withMessage('categoriaId debe ser un entero positivo.')
    .toInt(),
  body('prioridad')
    .isIn(PRIORIDADES)
    .withMessage(`La prioridad debe ser una de: ${PRIORIDADES.join(', ')}.`),
  body('usuarioId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('usuarioId debe ser un entero positivo.')
    .toInt(),
];

export const listarIncidentesSchema = [
  ...paginacionQuery(),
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
  query('estado')
    .optional()
    .isIn(ESTADOS_INCIDENTE)
    .withMessage(`El estado debe ser uno de: ${ESTADOS_INCIDENTE.join(', ')}.`),
];

export const actualizarEstadoIncidenteSchema = [
  body('estado')
    .isIn(ESTADOS_INCIDENTE)
    .withMessage(`El estado debe ser uno de: ${ESTADOS_INCIDENTE.join(', ')}.`),
];
