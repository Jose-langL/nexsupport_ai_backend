import { body } from 'express-validator';
import {
  paginacionQuery,
  textoBusquedaQuery,
} from './common.schema.js';

export const crearCategoriaSchema = [
  body('nombre')
    .isString()
    .withMessage('El nombre es obligatorio.')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre debe tener entre 2 y 80 caracteres.'),
  body('descripcion')
    .optional({ nullable: true })
    .isString()
    .withMessage('La descripcion debe ser texto.')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('La descripcion no puede superar 2000 caracteres.'),
];

export const listarCategoriasSchema = [
  ...paginacionQuery(),
  textoBusquedaQuery('busqueda'),
];
