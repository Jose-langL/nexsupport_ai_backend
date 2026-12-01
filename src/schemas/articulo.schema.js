import { body } from 'express-validator';
import {
  booleanoQuery,
  paginacionQuery,
  textoBusquedaQuery,
} from './common.schema.js';

const campoTexto = (nombre, minimo, maximo) =>
  body(nombre)
    .isString()
    .withMessage(`${nombre} es obligatorio.`)
    .trim()
    .isLength({ min: minimo, max: maximo })
    .withMessage(`${nombre} debe tener entre ${minimo} y ${maximo} caracteres.`);

const campoTextoOpcional = (nombre, minimo, maximo) =>
  body(nombre)
    .optional()
    .isString()
    .withMessage(`${nombre} debe ser texto.`)
    .trim()
    .isLength({ min: minimo, max: maximo })
    .withMessage(`${nombre} debe tener entre ${minimo} y ${maximo} caracteres.`);

const campoBooleanoOpcional = (nombre) =>
  body(nombre)
    .optional()
    .isBoolean()
    .withMessage(`${nombre} debe ser booleano.`)
    .toBoolean();

const pedirAlMenosUnCampo = () => (_valor, { req }) => {
  if (Object.keys(req.body ?? {}).length === 0) {
    throw new Error('Debes enviar al menos un campo para actualizar.');
  }
  return true;
};

export const crearArticuloSchema = [
  campoTexto('titulo', 5, 200),
  campoTexto('problema', 10, 5000),
  campoTexto('sintomas', 10, 5000),
  campoTexto('causa', 10, 5000),
  campoTexto('solucion', 10, 5000),
  campoBooleanoOpcional('activo'),
  campoBooleanoOpcional('verificado'),
  body('autorId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('autorId debe ser un entero positivo.')
    .toInt(),
];

export const actualizarArticuloSchema = [
  body().custom(pedirAlMenosUnCampo()),
  campoTextoOpcional('titulo', 5, 200),
  campoTextoOpcional('problema', 10, 5000),
  campoTextoOpcional('sintomas', 10, 5000),
  campoTextoOpcional('causa', 10, 5000),
  campoTextoOpcional('solucion', 10, 5000),
  campoBooleanoOpcional('activo'),
  campoBooleanoOpcional('verificado'),
  body('autorId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('autorId debe ser un entero positivo.')
    .toInt(),
];

export const cambiarEstadoArticuloSchema = [
  body().custom((_valor, { req }) => {
    if (req.body?.activo === undefined && req.body?.verificado === undefined) {
      throw new Error('Debes enviar activo o verificado.');
    }
    return true;
  }),
  campoBooleanoOpcional('activo'),
  campoBooleanoOpcional('verificado'),
];

export const listarArticulosSchema = [
  ...paginacionQuery(),
  booleanoQuery('soloElegibles'),
  textoBusquedaQuery('busqueda'),
];

export const reindexarArticulosSchema = [
  body('articuloId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('articuloId debe ser un entero positivo.')
    .toInt(),
  body('motivo')
    .optional()
    .isString()
    .withMessage('motivo debe ser texto.')
    .trim()
    .isLength({ min: 1, max: 120 })
    .withMessage('motivo debe tener entre 1 y 120 caracteres.'),
];
