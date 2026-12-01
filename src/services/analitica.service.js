import { sql } from '../config/db.js';
import { finDelDia, inicioDelDia, toNumber } from '../utils/format.js';
import { unirConAnd } from '../utils/sqlFragments.js';

function condicionesIncidentes({ fechaInicio, fechaFin, categoriaId, prioridad }) {
  const partes = [];
  if (fechaInicio) partes.push(sql`i.fecha_creacion >= ${inicioDelDia(fechaInicio)}`);
  if (fechaFin) partes.push(sql`i.fecha_creacion <= ${finDelDia(fechaFin)}`);
  if (categoriaId) partes.push(sql`i.categoria_id = ${categoriaId}`);
  if (prioridad) partes.push(sql`i.prioridad = ${prioridad}`);
  return partes;
}

function condicionesConsultas({ fechaInicio, fechaFin, categoriaId, prioridad }) {
  const partes = [];
  if (fechaInicio) partes.push(sql`q.fecha >= ${inicioDelDia(fechaInicio)}`);
  if (fechaFin) partes.push(sql`q.fecha <= ${finDelDia(fechaFin)}`);
  if (categoriaId) partes.push(sql`i.categoria_id = ${categoriaId}`);
  if (prioridad) partes.push(sql`i.prioridad = ${prioridad}`);
  return partes;
}

function condicionesCalificaciones({ fechaInicio, fechaFin, categoriaId, prioridad }) {
  const partes = [];
  if (fechaInicio) partes.push(sql`c.fecha >= ${inicioDelDia(fechaInicio)}`);
  if (fechaFin) partes.push(sql`c.fecha <= ${finDelDia(fechaFin)}`);
  if (categoriaId) partes.push(sql`i.categoria_id = ${categoriaId}`);
  if (prioridad) partes.push(sql`i.prioridad = ${prioridad}`);
  return partes;
}

function whereDe(partes) {
  if (!partes.length) return sql``;
  return sql`WHERE ${unirConAnd(partes)}`;
}

export async function obtenerResumen(filtros) {
  const crearWhere = () => whereDe(condicionesIncidentes(filtros));

  const [resumenFilas, porEstado, porPrioridad] = await Promise.all([
    sql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE i.estado = 'ABIERTO')::int AS abiertos,
        COUNT(*) FILTER (WHERE i.estado = 'EN_PROGRESO')::int AS en_progreso,
        COUNT(*) FILTER (WHERE i.estado = 'RESUELTO')::int AS resueltos,
        COUNT(*) FILTER (WHERE i.estado = 'CERRADO')::int AS cerrados,
        CASE
          WHEN COUNT(*) = 0 THEN 0
          ELSE ROUND(
            (
              100.0 * COUNT(*) FILTER (WHERE i.estado IN ('RESUELTO', 'CERRADO'))
              / COUNT(*)
            )::numeric,
            2
          )::float8
        END AS porcentaje_resolucion,
        COALESCE(
          ROUND(
            (
              AVG(
                EXTRACT(EPOCH FROM (i.fecha_resolucion - i.fecha_creacion)) / 3600.0
              ) FILTER (WHERE i.fecha_resolucion IS NOT NULL)
            )::numeric,
            2
          )::float8,
          0
        ) AS promedio_horas
      FROM incidentes i
      ${crearWhere()}
    `,
    sql`
      SELECT i.estado, COUNT(*)::int AS total
      FROM incidentes i
      ${crearWhere()}
      GROUP BY i.estado
      ORDER BY total DESC, i.estado ASC
    `,
    sql`
      SELECT i.prioridad, COUNT(*)::int AS total
      FROM incidentes i
      ${crearWhere()}
      GROUP BY i.prioridad
      ORDER BY total DESC, i.prioridad ASC
    `,
  ]);

  const resumen = resumenFilas[0] ?? {};
  return {
    total: toNumber(resumen.total),
    abiertos: toNumber(resumen.abiertos),
    enProgreso: toNumber(resumen.en_progreso),
    resueltos: toNumber(resumen.resueltos),
    cerrados: toNumber(resumen.cerrados),
    porcentajeResolucion: toNumber(resumen.porcentaje_resolucion),
    promedioHoras: toNumber(resumen.promedio_horas),
    porEstado: porEstado.map((fila) => ({
      estado: fila.estado,
      total: toNumber(fila.total),
    })),
    porPrioridad: porPrioridad.map((fila) => ({
      prioridad: fila.prioridad,
      total: toNumber(fila.total),
    })),
  };
}

export async function obtenerTendenciaSemanal(filtros) {
  const filas = await sql`
    SELECT
      to_char(DATE_TRUNC('week', i.fecha_creacion), 'YYYY-MM-DD') AS semana,
      COUNT(*)::int AS total
    FROM incidentes i
    ${whereDe(condicionesIncidentes(filtros))}
    GROUP BY 1
    ORDER BY 1 ASC
  `;

  return filas.map((fila) => ({
    semana: fila.semana,
    total: toNumber(fila.total),
  }));
}

export async function obtenerPorCategoria(filtros) {
  const filas = await sql`
    SELECT
      c.id AS categoria_id,
      c.nombre AS categoria,
      COUNT(*)::int AS total,
      ROUND(
        (
          100.0 * COUNT(*) / NULLIF(SUM(COUNT(*)) OVER (), 0)
        )::numeric,
        2
      )::float8 AS porcentaje
    FROM incidentes i
    JOIN categorias c ON c.id = i.categoria_id
    ${whereDe(condicionesIncidentes(filtros))}
    GROUP BY c.id, c.nombre
    ORDER BY total DESC, c.nombre ASC
  `;

  return filas.map((fila) => ({
    categoriaId: toNumber(fila.categoria_id),
    categoria: fila.categoria,
    total: toNumber(fila.total),
    porcentaje: toNumber(fila.porcentaje),
  }));
}

export async function obtenerEfectividadRag(filtros) {
  const filas = await sql`
    SELECT
      q.estado,
      COUNT(*)::int AS total,
      ROUND(
        (
          100.0 * COUNT(*) / NULLIF(SUM(COUNT(*)) OVER (), 0)
        )::numeric,
        2
      )::float8 AS porcentaje
    FROM consultas_ia q
    JOIN incidentes i ON i.id = q.incidente_id
    ${whereDe(condicionesConsultas(filtros))}
    GROUP BY q.estado
    ORDER BY total DESC, q.estado ASC
  `;

  return filas.map((fila) => ({
    estado: fila.estado,
    total: toNumber(fila.total),
    porcentaje: toNumber(fila.porcentaje),
  }));
}

export async function obtenerCalificaciones(filtros) {
  const crearWhere = () => whereDe(condicionesCalificaciones(filtros));

  const [resumenFilas, histogramaFilas] = await Promise.all([
    sql`
      SELECT
        COUNT(*)::int AS total,
        COALESCE(ROUND(AVG(c.puntuacion)::numeric, 2)::float8, 0) AS promedio
      FROM calificaciones c
      JOIN respuestas_ia r ON r.id = c.respuesta_id
      JOIN consultas_ia q ON q.id = r.consulta_id
      JOIN incidentes i ON i.id = q.incidente_id
      ${crearWhere()}
    `,
    sql`
      SELECT c.puntuacion, COUNT(*)::int AS total
      FROM calificaciones c
      JOIN respuestas_ia r ON r.id = c.respuesta_id
      JOIN consultas_ia q ON q.id = r.consulta_id
      JOIN incidentes i ON i.id = q.incidente_id
      ${crearWhere()}
      GROUP BY c.puntuacion
      ORDER BY c.puntuacion ASC
    `,
  ]);

  const resumen = resumenFilas[0] ?? {};
  const conteo = new Map(
    histogramaFilas.map((fila) => [toNumber(fila.puntuacion), toNumber(fila.total)]),
  );

  return {
    total: toNumber(resumen.total),
    promedio: toNumber(resumen.promedio),
    histograma: [1, 2, 3, 4, 5].map((puntuacion) => ({
      puntuacion,
      total: conteo.get(puntuacion) ?? 0,
    })),
  };
}

export async function obtenerDashboard(filtros) {
  const [resumen, porCategoria, tendenciaSemanal, efectividadRag, calificaciones] =
    await Promise.all([
      obtenerResumen(filtros),
      obtenerPorCategoria(filtros),
      obtenerTendenciaSemanal(filtros),
      obtenerEfectividadRag(filtros),
      obtenerCalificaciones(filtros),
    ]);

  return {
    resumen,
    porCategoria,
    tendenciaSemanal,
    efectividadRag,
    calificaciones,
  };
}
