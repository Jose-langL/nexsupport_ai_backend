import { sql } from '../config/db.js';
import { AppError } from '../errors/AppError.js';
import { toNumber } from '../utils/format.js';
import { mapCategoria } from '../utils/mappers.js';
import { textoONull } from '../utils/text.js';

export async function crearCategoria({ nombre, descripcion }) {
  const [creada] = await sql`
    INSERT INTO categorias (nombre, descripcion)
    VALUES (${nombre}, ${textoONull(descripcion)})
    RETURNING id, nombre, descripcion
  `;
  return mapCategoria(creada);
}

export async function listarCategorias({ page, limit, busqueda }) {
  const offset = (page - 1) * limit;
  const patron = busqueda ? `%${busqueda}%` : null;

  const construirWhere = () => {
    if (!patron) return sql``;
    return sql`WHERE c.nombre ILIKE ${patron} OR c.descripcion ILIKE ${patron}`;
  };

  const [filas, conteo] = await Promise.all([
    sql`
      SELECT c.id, c.nombre, c.descripcion
      FROM categorias c
      ${construirWhere()}
      ORDER BY c.nombre ASC
      LIMIT ${limit} OFFSET ${offset}
    `,
    sql`
      SELECT COUNT(*)::int AS total
      FROM categorias c
      ${construirWhere()}
    `,
  ]);

  const total = toNumber(conteo[0]?.total);
  return {
    items: filas.map(mapCategoria),
    paginacion: {
      page,
      limit,
      total,
      totalPaginas: Math.ceil(total / limit),
    },
  };
}

export async function obtenerCategoria(id) {
  const [fila] = await sql`
    SELECT id, nombre, descripcion FROM categorias WHERE id = ${id}
  `;
  if (!fila) {
    throw AppError.notFound(
      'REGISTRO_NO_ENCONTRADO',
      'La categoria indicada no existe.',
    );
  }
  return mapCategoria(fila);
}
