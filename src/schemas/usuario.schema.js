import { body, query } from 'express-validator';
import { ROLES_USUARIO } from '../constants/domain.js';
import {
  booleanoQuery,
  paginacionQuery,
  textoBusquedaQuery,
} from './common.schema.js';

export const crearUsuarioSchema = [
  body('nombre')
    .isString()
    .withMessage('El nombre es obligatorio.')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('El nombre debe tener entre 2 y 120 caracteres.'),
  body('correo')
    .isString()
    .withMessage('El correo es obligatorio.')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('El correo no es valido.')
    .isLength({ max: 160 })
    .withMessage('El correo no puede superar 160 caracteres.'),
  body('password')
    .isString()
    .withMessage('La contrasena es obligatoria.')
    .isLength({ min: 8, max: 128 })
    .withMessage('La contrasena debe tener entre 8 y 128 caracteres.')
    .bail()
    .custom((valor) => Buffer.byteLength(valor, 'utf8') <= 72)
    .withMessage('La contrasena no puede superar 72 bytes UTF-8.'),
  body('rol')
    .default('USUARIO')
    .isIn(ROLES_USUARIO)
    .withMessage(`El rol debe ser uno de: ${ROLES_USUARIO.join(', ')}.`),
  body('areaId')
    .isInt({ min: 1 })
    .withMessage('areaId debe ser un entero positivo.')
    .toInt(),
  body('activo')
    .optional()
    .isBoolean()
    .withMessage('activo debe ser booleano.')
    .toBoolean(),
];

export const listarUsuariosSchema = [
  ...paginacionQuery(),
  booleanoQuery('activo'),
  query('areaId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('areaId debe ser un entero positivo.')
    .toInt(),
  query('rol')
    .optional()
    .isIn(ROLES_USUARIO)
    .withMessage(`El rol debe ser uno de: ${ROLES_USUARIO.join(', ')}.`),
  textoBusquedaQuery('busqueda'),
];

export const crearAreaSchema = [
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
  body('activo')
    .optional()
    .isBoolean()
    .withMessage('activo debe ser booleano.')
    .toBoolean(),
];

export const listarAreasSchema = [
  ...paginacionQuery(),
  booleanoQuery('activo'),
  textoBusquedaQuery('busqueda'),
];
