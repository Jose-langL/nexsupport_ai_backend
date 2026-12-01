import { param, query } from 'express-validator';

/**
 * Comprueba que una cadena sea una fecha real en formato YYYY-MM-DD.
 * No se usa Date.parse directo porque normaliza dias inexistentes (2026-02-30).
 */
export function esFechaISO(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

/** Cadenas comunes de paginacion: page >= 1 y limit entre 1 y 100. */
export function paginacionQuery() {
  return [
    query('page')
      .default(1)
      .isInt({ min: 1 })
      .withMessage('page debe ser un entero mayor o igual a 1.')
      .toInt(),
    query('limit')
      .default(20)
      .isInt({ min: 1, max: 100 })
      .withMessage('limit debe ser un entero entre 1 y 100.')
      .toInt(),
  ];
}

export const idParamSchema = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('El id debe ser un entero positivo.')
    .toInt(),
];

export function fechaQuery(campo) {
  return query(campo)
    .optional()
    .trim()
    .custom(esFechaISO)
    .withMessage('Usa una fecha valida en formato YYYY-MM-DD.');
}

export function rangoFechasQuery() {
  return query('fechaFin').custom((fechaFin, { req }) => {
    const fechaInicio = req.query.fechaInicio;
    if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
      throw new Error('fechaInicio no puede ser posterior a fechaFin.');
    }
    return true;
  });
}

export function booleanoQuery(campo) {
  return query(campo)
    .optional()
    .isIn(['true', 'false', '1', '0'])
    .withMessage(`${campo} debe ser true o false.`)
    .toBoolean();
}

export function textoBusquedaQuery(campo, maximo = 120) {
  return query(campo)
    .optional()
    .trim()
    .isLength({ max: maximo })
    .withMessage(`${campo} no puede superar ${maximo} caracteres.`);
}
