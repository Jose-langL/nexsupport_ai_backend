import { sql } from '../config/db.js';
import { AppError } from '../errors/AppError.js';
import { hashPassword } from '../utils/hash.js';
import { toNumber } from '../utils/format.js';
import { mapArea, mapUsuario } from '../utils/mappers.js';
import { textoONull } from '../utils/text.js';
import { unirConAnd } from '../utils/sqlFragments.js';

export async function crearUsuario(datos) {
  const [area] = await sql`
    SELECT id FROM areas WHERE id = ${datos.areaId} AND activo = TRUE
  `;
  if (!area) {
    throw AppError.badRequest(
      'AREA_INEXISTENTE',
      'El area indicada no existe o no esta activa.',
    );
  }

  const passwordHash = await hashPassword(datos.password);

  const [creado] = await sql`
    INSERT INTO usuarios (
      nombre, correo, password_hash, rol, area_id, activo
    )
    VALUES (
      ${datos.nombre}, ${datos.correo}, ${passwordHash},
      ${datos.rol ?? 'USUARIO'}, ${datos.areaId}, ${datos.activo ?? true}
    )
    RETURNING id
  `;

  return obtenerUsuario(creado.id);
}

export async function listarUsuarios({ page, limit, activo, areaId, rol, busqueda }) {
  const offset = (page - 1) * limit;
  const patron = busqueda ? `%${busqueda}%` : null;

  const construirWhere = () => {
    const partes = [];
    if (activo !== undefined) partes.push(sql`u.activo = ${activo}`);
    if (areaId) partes.push(sql`u.area_id = ${areaId}`);
    if (rol) partes.push(sql`u.rol = ${rol}`);
    if (patron) {
      partes.push(sql`(u.nombre ILIKE ${patron} OR u.correo ILIKE ${patron})`);
    }
    if (!partes.length) return sql``;
    return sql`WHERE ${unirConAnd(partes)}`;
  };

  const [filas, conteo] = await Promise.all([
    sql`
      SELECT
        u.id, u.nombre, u.correo, u.rol, u.area_id, u.activo, u.creado_en,
        a.nombre AS area_nombre
      FROM usuarios u
      JOIN areas a ON a.id = u.area_id
      ${construirWhere()}
      ORDER BY u.nombre ASC
      LIMIT ${limit} OFFSET ${offset}
    `,
    sql`
      SELECT COUNT(*)::int AS total
      FROM usuarios u
      ${construirWhere()}
    `,
  ]);

  const total = toNumber(conteo[0]?.total);
  return {
    items: filas.map(mapUsuario),
    paginacion: {
      page,
      limit,
      total,
      totalPaginas: Math.ceil(total / limit),
    },
  };
}

export async function obtenerUsuario(id) {
  const [fila] = await sql`
    SELECT
      u.id, u.nombre, u.correo, u.rol, u.area_id, u.activo, u.creado_en,
      a.nombre AS area_nombre
    FROM usuarios u
    JOIN areas a ON a.id = u.area_id
    WHERE u.id = ${id}
  `;
  if (!fila) {
    throw AppError.notFound(
      'REGISTRO_NO_ENCONTRADO',
      'El usuario indicado no existe.',
    );
  }
  return mapUsuario(fila);
}

export async function crearArea({ nombre, descripcion, activo }) {
  const [creada] = await sql`
    INSERT INTO areas (nombre, descripcion, activo)
    VALUES (${nombre}, ${textoONull(descripcion)}, ${activo ?? true})
    RETURNING id, nombre, descripcion, activo
  `;
  return mapArea(creada);
}

export async function listarAreas({ page, limit, activo, busqueda }) {
  const offset = (page - 1) * limit;
  const patron = busqueda ? `%${busqueda}%` : null;

  const construirWhere = () => {
    const partes = [];
    if (activo !== undefined) partes.push(sql`a.activo = ${activo}`);
    if (patron) partes.push(sql`a.nombre ILIKE ${patron}`);
    if (!partes.length) return sql``;
    return sql`WHERE ${unirConAnd(partes)}`;
  };

  const [filas, conteo] = await Promise.all([
    sql`
      SELECT a.id, a.nombre, a.descripcion, a.activo
      FROM areas a
      ${construirWhere()}
      ORDER BY a.nombre ASC
      LIMIT ${limit} OFFSET ${offset}
    `,
    sql`
      SELECT COUNT(*)::int AS total
      FROM areas a
      ${construirWhere()}
    `,
  ]);

  const total = toNumber(conteo[0]?.total);
  return {
    items: filas.map(mapArea),
    paginacion: {
      page,
      limit,
      total,
      totalPaginas: Math.ceil(total / limit),
    },
  };
}
