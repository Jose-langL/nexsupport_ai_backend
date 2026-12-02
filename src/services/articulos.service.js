import * as n8n from '../clients/n8n.client.js';
import { sql } from '../config/db.js';
import { AppError } from '../errors/AppError.js';
import { hashArticulo } from '../utils/hash.js';
import { toIso, toNumber } from '../utils/format.js';
import { mapArticulo } from '../utils/mappers.js';
import { unirConAnd } from '../utils/sqlFragments.js';

async function obtenerFilaArticulo(id) {
  const [row] = await sql`
    SELECT
      ac.id,
      ac.titulo,
      ac.problema,
      ac.sintomas,
      ac.causa,
      ac.solucion,
      ac.fecha_creacion,
      ac.fecha_actualizacion,
      ac.activo,
      ac.verificado,
      ac.contenido_hash,
      ac.indexado_en,
      ac.autor_id,
      u.nombre AS autor_nombre
    FROM articulos_conocimiento ac
    JOIN usuarios u ON u.id = ac.autor_id
    WHERE ac.id = ${id}
  `;
  return row ?? null;
}

async function resolverAutorId(autorId) {
  if (autorId !== undefined && autorId !== null) {
    const [autor] = await sql`
      SELECT id FROM usuarios WHERE id = ${autorId} AND activo = TRUE
    `;
    if (!autor) {
      throw AppError.badRequest(
        'USUARIO_INEXISTENTE',
        'El autor indicado no existe o no esta activo.',
      );
    }
    return toNumber(autor.id);
  }

  const [autor] = await sql`
    SELECT id
    FROM usuarios
    WHERE activo = TRUE
    ORDER BY CASE WHEN rol = 'ADMINISTRADOR' THEN 0 ELSE 1 END, id ASC
    LIMIT 1
  `;
  if (!autor) {
    throw AppError.badRequest(
      'USUARIO_INEXISTENTE',
      'No hay un usuario activo que pueda figurar como autor.',
    );
  }
  return toNumber(autor.id);
}

async function sincronizarArticulo({ articuloId, motivo, elegible, contenidoHash }) {
  try {
    const respuesta = await n8n.dispararIndexacion({
      articuloId,
      motivo,
      elegible,
      contenidoHash,
    });
    if (textoLimpio(respuesta?.estado).toUpperCase() === 'ERROR') {
      return 'fallida';
    }
    await sql`
      UPDATE articulos_conocimiento
      SET indexado_en = ${elegible ? new Date() : null}
      WHERE id = ${articuloId}
    `;
    return 'solicitada';
  } catch {
    return 'fallida';
  }
}

function textoLimpio(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}

export async function crearArticulo(datos) {
  const autorId = await resolverAutorId(datos.autorId);
  const contenidoHash = hashArticulo(datos);
  const activo = datos.activo ?? true;
  const verificado = datos.verificado ?? false;

  const [creado] = await sql`
    INSERT INTO articulos_conocimiento (
      titulo, problema, sintomas, causa, solucion,
      activo, verificado, contenido_hash, autor_id
    )
    VALUES (
      ${datos.titulo}, ${datos.problema}, ${datos.sintomas},
      ${datos.causa}, ${datos.solucion}, ${activo}, ${verificado},
      ${contenidoHash}, ${autorId}
    )
    RETURNING id
  `;

  const fila = await obtenerFilaArticulo(creado.id);
  const elegible = Boolean(fila.activo && fila.verificado);
  const reindexacion = elegible
    ? await sincronizarArticulo({
        articuloId: toNumber(fila.id),
        motivo: 'creacion',
        elegible,
        contenidoHash,
      })
    : 'no_requerida';

  return { data: mapArticulo(await obtenerFilaArticulo(creado.id)), reindexacion };
}

export async function listarArticulos(filtros) {
  const { page, limit, soloElegibles, busqueda } = filtros;
  const offset = (page - 1) * limit;

  const construirWhere = () => {
    const partes = [];
    if (soloElegibles) {
      partes.push(sql`ac.activo = TRUE AND ac.verificado = TRUE`);
    }
    if (busqueda) {
      const patron = `%${busqueda}%`;
      partes.push(sql`(
        ac.titulo ILIKE ${patron}
        OR ac.problema ILIKE ${patron}
        OR ac.sintomas ILIKE ${patron}
        OR ac.causa ILIKE ${patron}
        OR ac.solucion ILIKE ${patron}
      )`);
    }
    if (!partes.length) return sql``;
    return sql`WHERE ${unirConAnd(partes)}`;
  };

  const [filas, conteo] = await Promise.all([
    sql`
      SELECT
        ac.id,
        ac.titulo,
        ac.problema,
        ac.sintomas,
        ac.causa,
        ac.solucion,
        ac.fecha_creacion,
        ac.fecha_actualizacion,
        ac.activo,
        ac.verificado,
        ac.contenido_hash,
        ac.indexado_en,
        ac.autor_id,
        u.nombre AS autor_nombre
      FROM articulos_conocimiento ac
      JOIN usuarios u ON u.id = ac.autor_id
      ${construirWhere()}
      ORDER BY ac.fecha_actualizacion DESC, ac.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `,
    sql`
      SELECT COUNT(*)::int AS total
      FROM articulos_conocimiento ac
      ${construirWhere()}
    `,
  ]);

  const total = toNumber(conteo[0]?.total);
  return {
    items: filas.map(mapArticulo),
    paginacion: {
      page,
      limit,
      total,
      totalPaginas: Math.ceil(total / limit),
    },
  };
}

export async function obtenerArticulo(id) {
  const fila = await obtenerFilaArticulo(id);
  if (!fila) {
    throw AppError.notFound(
      'ARTICULO_NO_ENCONTRADO',
      'El articulo indicado no existe.',
    );
  }
  return mapArticulo(fila);
}

export async function actualizarArticulo(id, datos) {
  const existente = await obtenerFilaArticulo(id);
  if (!existente) {
    throw AppError.notFound(
      'ARTICULO_NO_ENCONTRADO',
      'El articulo indicado no existe.',
    );
  }

  const autorId =
    datos.autorId !== undefined
      ? await resolverAutorId(datos.autorId)
      : toNumber(existente.autor_id);

  const contenido = {
    titulo: datos.titulo ?? existente.titulo,
    problema: datos.problema ?? existente.problema,
    sintomas: datos.sintomas ?? existente.sintomas,
    causa: datos.causa ?? existente.causa,
    solucion: datos.solucion ?? existente.solucion,
  };
  const contenidoHash = hashArticulo(contenido);
  const contenidoCambio = contenidoHash !== existente.contenido_hash;
  const activo = datos.activo ?? Boolean(existente.activo);
  const verificado = datos.verificado ?? Boolean(existente.verificado);
  const elegibleAnterior = Boolean(existente.activo && existente.verificado);
  const elegibleNuevo = activo && verificado;
  const estadoCambio =
    activo !== Boolean(existente.activo) ||
    verificado !== Boolean(existente.verificado);

  await sql`
    UPDATE articulos_conocimiento
    SET
      titulo = ${contenido.titulo},
      problema = ${contenido.problema},
      sintomas = ${contenido.sintomas},
      causa = ${contenido.causa},
      solucion = ${contenido.solucion},
      activo = ${activo},
      verificado = ${verificado},
      contenido_hash = ${contenidoHash},
      autor_id = ${autorId},
      fecha_actualizacion = ${contenidoCambio || estadoCambio ? new Date() : existente.fecha_actualizacion}
    WHERE id = ${id}
  `;

  const requiereSincronizacion =
    elegibleAnterior !== elegibleNuevo || (elegibleNuevo && contenidoCambio);

  let reindexacion = 'no_requerida';
  if (requiereSincronizacion) {
    reindexacion = await sincronizarArticulo({
      articuloId: id,
      motivo: contenidoCambio ? 'actualizacion' : 'cambio_estado',
      elegible: elegibleNuevo,
      contenidoHash,
    });
  }

  return { data: mapArticulo(await obtenerFilaArticulo(id)), reindexacion };
}

export async function cambiarEstadoArticulo(id, datos) {
  const existente = await obtenerFilaArticulo(id);
  if (!existente) {
    throw AppError.notFound(
      'ARTICULO_NO_ENCONTRADO',
      'El articulo indicado no existe.',
    );
  }

  const activo = datos.activo ?? Boolean(existente.activo);
  const verificado = datos.verificado ?? Boolean(existente.verificado);
  const elegibleAnterior = Boolean(existente.activo && existente.verificado);
  const elegibleNuevo = activo && verificado;
  const estadoCambio =
    activo !== Boolean(existente.activo) ||
    verificado !== Boolean(existente.verificado);

  await sql`
    UPDATE articulos_conocimiento
    SET
      activo = ${activo},
      verificado = ${verificado},
      fecha_actualizacion = ${estadoCambio ? new Date() : existente.fecha_actualizacion}
    WHERE id = ${id}
  `;

  let reindexacion = 'no_requerida';
  if (elegibleAnterior !== elegibleNuevo) {
    reindexacion = await sincronizarArticulo({
      articuloId: id,
      motivo: 'cambio_estado',
      elegible: elegibleNuevo,
      contenidoHash: existente.contenido_hash,
    });
  }

  const fila = await obtenerFilaArticulo(id);
  return {
    data: mapArticulo(fila),
    reindexacion,
  };
}

export async function reindexarArticulos({ articuloId, motivo }) {
  const payload = { motivo: motivo ?? 'manual' };

  if (articuloId !== undefined) {
    const articulo = await obtenerFilaArticulo(articuloId);
    if (!articulo) {
      throw AppError.notFound(
        'ARTICULO_NO_ENCONTRADO',
        'El articulo indicado no existe.',
      );
    }
    payload.articuloId = toNumber(articulo.id);
    payload.elegible = Boolean(articulo.activo && articulo.verificado);
    payload.contenidoHash = articulo.contenido_hash;
  }

  let respuesta;
  try {
    respuesta = await n8n.dispararIndexacion(payload);
  } catch {
    throw AppError.badGateway(
      'REINDEXACION_FALLIDA',
      'No fue posible disparar la reindexacion del Flujo 1.',
    );
  }

  if (textoLimpio(respuesta?.estado).toUpperCase() === 'ERROR') {
    throw AppError.badGateway(
      'REINDEXACION_FALLIDA',
      'El Flujo 1 reporto un error durante la reindexacion.',
    );
  }

  const resultado = respuesta?.resultado ?? respuesta?.data ?? respuesta ?? {};
  return { estado: 'COMPLETADA', resultado };
}

export async function obtenerArticulosElegibles() {
  const filas = await sql`
    SELECT
      id, titulo, problema, sintomas, causa, solucion,
      contenido_hash, fecha_actualizacion, indexado_en
    FROM articulos_conocimiento
    WHERE activo = TRUE AND verificado = TRUE
    ORDER BY id ASC
  `;

  return filas.map((fila) => ({
    id: toNumber(fila.id),
    titulo: fila.titulo,
    problema: fila.problema,
    sintomas: fila.sintomas,
    causa: fila.causa,
    solucion: fila.solucion,
    contenidoHash: fila.contenido_hash,
    fechaActualizacion: toIso(fila.fecha_actualizacion),
    indexadoEn: toIso(fila.indexado_en),
  }));
}
