import { sql } from '../config/db.js';
import { AppError } from '../errors/AppError.js';
import { finDelDia, inicioDelDia, toNumber } from '../utils/format.js';
import { mapIncidente } from '../utils/mappers.js';
import { unirConAnd } from '../utils/sqlFragments.js';
import { obtenerAsistenciasIncidente } from './asistente.service.js';

function condicionesIncidentes({
  fechaInicio,
  fechaFin,
  categoriaId,
  prioridad,
  estado,
}) {
  const partes = [];
  if (fechaInicio) partes.push(sql`i.fecha_creacion >= ${inicioDelDia(fechaInicio)}`);
  if (fechaFin) partes.push(sql`i.fecha_creacion <= ${finDelDia(fechaFin)}`);
  if (categoriaId) partes.push(sql`i.categoria_id = ${categoriaId}`);
  if (prioridad) partes.push(sql`i.prioridad = ${prioridad}`);
  if (estado) partes.push(sql`i.estado = ${estado}`);
  return partes;
}

function whereDe(partes) {
  if (!partes.length) return sql``;
  return sql`WHERE ${unirConAnd(partes)}`;
}

async function obtenerFilaIncidente(id) {
  const [row] = await sql`
    SELECT
      i.id,
      i.titulo,
      i.descripcion,
      i.categoria_id,
      c.nombre AS categoria_nombre,
      i.prioridad,
      i.estado,
      i.fecha_creacion,
      i.fecha_resolucion,
      i.usuario_id,
      u.nombre AS usuario_nombre,
      a.nombre AS area_nombre
    FROM incidentes i
    JOIN categorias c ON c.id = i.categoria_id
    JOIN usuarios u ON u.id = i.usuario_id
    LEFT JOIN areas a ON a.id = u.area_id
    WHERE i.id = ${id}
  `;
  return row ?? null;
}

export async function crearIncidente(datos) {
  const [categoria] = await sql`
    SELECT id FROM categorias WHERE id = ${datos.categoriaId}
  `;
  if (!categoria) {
    throw AppError.badRequest(
      'CATEGORIA_INEXISTENTE',
      'La categoria indicada no existe.',
    );
  }

  const [usuario] = await sql`
    SELECT id FROM usuarios WHERE id = ${datos.usuarioId}
  `;
  if (!usuario) {
    throw AppError.badRequest(
      'USUARIO_INEXISTENTE',
      'El usuario responsable indicado no existe.',
    );
  }

  const [creado] = await sql`
    INSERT INTO incidentes (
      titulo, descripcion, categoria_id, prioridad, estado, usuario_id
    )
    VALUES (
      ${datos.titulo}, ${datos.descripcion}, ${datos.categoriaId},
      ${datos.prioridad}, 'ABIERTO', ${datos.usuarioId}
    )
    RETURNING id
  `;

  const fila = await obtenerFilaIncidente(creado.id);
  return mapIncidente(fila);
}

export async function listarIncidentes(filtros) {
  const { page, limit } = filtros;
  const offset = (page - 1) * limit;

  const construirWhere = () => whereDe(condicionesIncidentes(filtros));

  const [filas, conteo] = await Promise.all([
    sql`
      SELECT
        i.id,
        i.titulo,
        i.descripcion,
        i.categoria_id,
        c.nombre AS categoria_nombre,
        i.prioridad,
        i.estado,
        i.fecha_creacion,
        i.fecha_resolucion,
        i.usuario_id,
        u.nombre AS usuario_nombre,
        a.nombre AS area_nombre
      FROM incidentes i
      JOIN categorias c ON c.id = i.categoria_id
      JOIN usuarios u ON u.id = i.usuario_id
      LEFT JOIN areas a ON a.id = u.area_id
      ${construirWhere()}
      ORDER BY i.fecha_creacion DESC, i.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `,
    sql`
      SELECT COUNT(*)::int AS total
      FROM incidentes i
      ${construirWhere()}
    `,
  ]);

  const total = toNumber(conteo[0]?.total);
  return {
    items: filas.map(mapIncidente),
    paginacion: {
      page,
      limit,
      total,
      totalPaginas: Math.ceil(total / limit),
    },
  };
}

export async function obtenerIncidente(id) {
  const fila = await obtenerFilaIncidente(id);
  if (!fila) {
    throw AppError.notFound(
      'INCIDENTE_NO_ENCONTRADO',
      'El incidente indicado no existe.',
    );
  }

  const asistencias = await obtenerAsistenciasIncidente(id);
  const consultas = asistencias.map(({ consultaId, ...resto }) => ({
    id: consultaId,
    ...resto,
  }));

  return { ...mapIncidente(fila), consultas };
}

export async function actualizarEstadoIncidente(id, estado) {
  const [actualizado] = await sql`
    UPDATE incidentes
    SET
      estado = ${estado},
      fecha_resolucion = CASE
        WHEN ${estado} IN ('RESUELTO', 'CERRADO')
          THEN COALESCE(fecha_resolucion, CURRENT_TIMESTAMP)
        ELSE NULL
      END
    WHERE id = ${id}
    RETURNING id
  `;

  if (!actualizado) {
    throw AppError.notFound(
      'INCIDENTE_NO_ENCONTRADO',
      'El incidente indicado no existe.',
    );
  }

  const fila = await obtenerFilaIncidente(id);
  return mapIncidente(fila);
}

export async function consultarAsistenciasIncidente(id) {
  const [incidente] = await sql`
    SELECT id FROM incidentes WHERE id = ${id}
  `;
  if (!incidente) {
    throw AppError.notFound(
      'INCIDENTE_NO_ENCONTRADO',
      'El incidente indicado no existe.',
    );
  }
  return obtenerAsistenciasIncidente(id);
}
