import * as n8nPredeterminado from '../clients/n8n.client.js';
import { sql as sqlPredeterminado } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';
import { toIso, toNumber } from '../utils/format.js';
import { textoLimpio, textoONull } from '../utils/text.js';

function normalizarCuerpo(payload) {
  if (Array.isArray(payload)) return payload[0] ?? {};
  if (
    payload &&
    typeof payload === 'object' &&
    payload.data &&
    typeof payload.data === 'object' &&
    !Array.isArray(payload.data) &&
    payload.estado === undefined &&
    payload.fuentes === undefined
  ) {
    return payload.data;
  }
  return payload ?? {};
}

function extraerFuentes(cuerpo) {
  const bruto = cuerpo.fuentes ?? cuerpo.fuentesUsadas ?? cuerpo.sources;
  if (bruto === undefined || bruto === null) return [];
  if (!Array.isArray(bruto)) {
    throw AppError.badGateway(
      'N8N_RESPUESTA_INVALIDA',
      'n8n devolvio fuentes con un formato invalido.',
    );
  }

  return bruto
    .map((fuente) => {
      const articuloId = toNumber(
        fuente?.articuloId ?? fuente?.articulo_id ?? fuente?.id,
        null,
      );
      const similitud = toNumber(
        fuente?.similitud ?? fuente?.score ?? fuente?.puntaje,
        null,
      );
      if (!Number.isInteger(articuloId) || articuloId <= 0) return null;
      if (similitud === null || similitud < 0 || similitud > 1) return null;
      return { articuloId, similitud };
    })
    .filter(Boolean);
}

function extraerTexto(cuerpo) {
  const candidatos = [
    cuerpo.solucionSugerida,
    cuerpo.respuesta,
    cuerpo.texto,
    cuerpo.answer,
  ];
  for (const candidato of candidatos) {
    const texto = textoLimpio(candidato);
    if (texto) return texto;
  }
  return null;
}

function extraerPasos(cuerpo) {
  const bruto = cuerpo.pasos ?? cuerpo.pasosRecomendados ?? cuerpo.steps;
  if (bruto === undefined || bruto === null) return [];
  if (!Array.isArray(bruto)) {
    throw AppError.badGateway(
      'N8N_RESPUESTA_INVALIDA',
      'n8n devolvio pasos con un formato invalido.',
    );
  }
  return bruto.map((paso) => textoLimpio(paso)).filter(Boolean);
}

/**
 * Deduplica por articuloId, conserva la similitud maxima, descarta las que
 * estan bajo el umbral, cruza con los articulos elegibles y recorta a topK.
 */
export function deduplicarYFiltrar(fuentes, articulosValidos, umbral, topK) {
  const titulos = new Map(
    (articulosValidos ?? []).map((articulo) => [
      toNumber(articulo.id),
      articulo.titulo,
    ]),
  );
  const porArticulo = new Map();

  for (const fuente of fuentes ?? []) {
    const articuloId = toNumber(fuente.articuloId, null);
    const similitud = toNumber(fuente.similitud, null);
    if (!Number.isInteger(articuloId) || similitud === null) continue;
    if (!titulos.has(articuloId)) continue;
    if (similitud < umbral) continue;

    const actual = porArticulo.get(articuloId);
    if (!actual || similitud > actual.similitud) {
      porArticulo.set(articuloId, {
        articuloId,
        titulo: titulos.get(articuloId),
        similitud: Math.round(similitud * 10000) / 10000,
      });
    }
  }

  return [...porArticulo.values()]
    .sort((a, b) => b.similitud - a.similitud)
    .slice(0, topK);
}

function mapearErrorN8n(error) {
  if (error instanceof AppError) return error;
  if (error?.code === 'N8N_TIMEOUT') {
    return AppError.gatewayTimeout(
      'N8N_TIMEOUT',
      'El asistente supero el tiempo de espera configurado.',
    );
  }
  if (error?.code === 'N8N_RESPUESTA_INVALIDA') {
    return AppError.badGateway(
      'N8N_RESPUESTA_INVALIDA',
      'El asistente devolvio una respuesta con formato invalido.',
    );
  }
  return AppError.badGateway(
    'ASISTENTE_NO_DISPONIBLE',
    'El asistente no esta disponible en este momento.',
  );
}

export function crearAsistenteService({
  db = sqlPredeterminado,
  n8n = n8nPredeterminado,
  config = env,
} = {}) {
  async function consultarAsistente({
    incidenteId,
    descripcion,
    usuarioId,
  }) {
    const pregunta = textoLimpio(descripcion);
    if (!pregunta) {
      throw AppError.badRequest(
        'DESCRIPCION_VACIA',
        'La descripcion no puede estar vacia.',
      );
    }

    const [incidente] = await db`
      SELECT id, usuario_id
      FROM incidentes
      WHERE id = ${incidenteId}
    `;
    if (!incidente) {
      throw AppError.notFound(
        'INCIDENTE_NO_ENCONTRADO',
        'El incidente indicado no existe.',
      );
    }

    let usuarioConsulta = toNumber(usuarioId ?? incidente.usuario_id);
    if (usuarioId !== undefined && usuarioId !== null) {
      const [usuario] = await db`
        SELECT id FROM usuarios WHERE id = ${usuarioId}
      `;
      if (!usuario) {
        throw AppError.badRequest(
          'USUARIO_INEXISTENTE',
          'El usuario que realiza la consulta no existe.',
        );
      }
      usuarioConsulta = toNumber(usuario.id);
    }

    const [consulta] = await db`
      INSERT INTO consultas_ia (incidente_id, usuario_id, pregunta, estado)
      VALUES (${incidenteId}, ${usuarioConsulta}, ${pregunta}, 'PENDIENTE')
      RETURNING id
    `;
    const consultaId = toNumber(consulta.id);

    try {
      const payload = await n8n.consultarRag({
        consultaId,
        incidenteId,
        descripcion: pregunta,
        topK: config.RAG_TOP_K,
        umbral: config.RAG_SIMILARITY_THRESHOLD,
      });

      const cuerpo = normalizarCuerpo(payload);
      if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
        throw AppError.badGateway(
          'N8N_RESPUESTA_INVALIDA',
          'n8n devolvio una respuesta con formato invalido.',
        );
      }
      const estadoN8n = textoLimpio(cuerpo.estado).toUpperCase();

      if (estadoN8n === 'ERROR') {
        throw AppError.badGateway(
          'ASISTENTE_ERROR',
          'El asistente reporto un error al generar la respuesta.',
        );
      }

      if (!['RESPONDIDA', 'SIN_RESULTADOS'].includes(estadoN8n)) {
        throw AppError.badGateway(
          'N8N_RESPUESTA_INVALIDA',
          'n8n devolvio una respuesta sin un estado reconocido.',
        );
      }

      const fuentesBrutas = extraerFuentes(cuerpo);

      if (estadoN8n === 'SIN_RESULTADOS') {
        await db`
          UPDATE consultas_ia
          SET estado = 'SIN_RESULTADOS'
          WHERE id = ${consultaId}
        `;
        return {
          consultaId,
          estado: 'SIN_RESULTADOS',
          solucionSugerida: null,
          pasos: [],
          fuentes: [],
        };
      }

      if (fuentesBrutas.length === 0) {
        throw AppError.badGateway(
          'N8N_RESPUESTA_INVALIDA',
          'n8n marco la consulta como respondida pero no devolvio fuentes.',
        );
      }

      const solucion = extraerTexto(cuerpo);
      if (!solucion) {
        throw AppError.badGateway(
          'ASISTENTE_SIN_TEXTO',
          'El asistente devolvio fuentes pero no un texto de solucion.',
        );
      }
      const pasos = extraerPasos(cuerpo);

      const ids = [...new Set(fuentesBrutas.map((fuente) => fuente.articuloId))];
      const articulosValidos = await db`
        SELECT id, titulo
        FROM articulos_conocimiento
        WHERE id IN ${db(ids)}
          AND activo = TRUE
          AND verificado = TRUE
      `;

      const fuentes = deduplicarYFiltrar(
        fuentesBrutas,
        articulosValidos,
        config.RAG_SIMILARITY_THRESHOLD,
        config.RAG_TOP_K,
      );

      if (fuentes.length === 0) {
        await db`
          UPDATE consultas_ia
          SET estado = 'SIN_RESULTADOS'
          WHERE id = ${consultaId}
        `;
        return {
          consultaId,
          estado: 'SIN_RESULTADOS',
          solucionSugerida: null,
          pasos: [],
          fuentes: [],
        };
      }

      const respuestaId = await db.begin(async (tx) => {
        const [respuesta] = await tx`
          INSERT INTO respuestas_ia (consulta_id, respuesta)
          VALUES (${consultaId}, ${solucion})
          RETURNING id
        `;
        const idRespuesta = toNumber(respuesta.id);
        for (const fuente of fuentes) {
          await tx`
            INSERT INTO fuentes_respuesta (respuesta_id, articulo_id, similitud)
            VALUES (${idRespuesta}, ${fuente.articuloId}, ${fuente.similitud})
          `;
        }
        await tx`
          UPDATE consultas_ia
          SET estado = 'RESPONDIDA'
          WHERE id = ${consultaId}
        `;
        return idRespuesta;
      });

      return {
        consultaId,
        respuestaId,
        estado: 'RESPONDIDA',
        solucionSugerida: solucion,
        pasos,
        fuentes,
      };
    } catch (error) {
      await db`
        UPDATE consultas_ia
        SET estado = 'ERROR'
        WHERE id = ${consultaId}
      `.catch(() => {});
      throw mapearErrorN8n(error);
    }
  }

  async function obtenerAsistenciasIncidente(incidenteId) {
    const consultas = await db`
      SELECT
        q.id AS consulta_id,
        q.pregunta,
        q.fecha,
        q.estado,
        r.id AS respuesta_id,
        r.respuesta AS texto,
        r.fecha AS respuesta_fecha
      FROM consultas_ia q
      LEFT JOIN respuestas_ia r ON r.consulta_id = q.id
      WHERE q.incidente_id = ${incidenteId}
      ORDER BY q.fecha ASC, q.id ASC
    `;

    const respuestasIds = consultas
      .map((fila) => toNumber(fila.respuesta_id, null))
      .filter((id) => Number.isInteger(id));

    let fuentes = [];
    let calificaciones = [];

    if (respuestasIds.length > 0) {
      [fuentes, calificaciones] = await Promise.all([
        db`
          SELECT
            f.respuesta_id,
            f.articulo_id,
            f.similitud::float8 AS similitud,
            a.titulo
          FROM fuentes_respuesta f
          JOIN articulos_conocimiento a ON a.id = f.articulo_id
          WHERE f.respuesta_id IN ${db(respuestasIds)}
          ORDER BY f.similitud DESC, a.titulo ASC
        `,
        db`
          SELECT
            c.id,
            c.respuesta_id,
            c.usuario_id,
            c.puntuacion,
            c.comentario,
            c.fecha,
            u.nombre AS usuario_nombre
          FROM calificaciones c
          JOIN usuarios u ON u.id = c.usuario_id
          WHERE c.respuesta_id IN ${db(respuestasIds)}
          ORDER BY c.fecha ASC, c.id ASC
        `,
      ]);
    }

    const fuentesPorRespuesta = new Map();
    for (const fuente of fuentes) {
      const id = toNumber(fuente.respuesta_id);
      if (!fuentesPorRespuesta.has(id)) fuentesPorRespuesta.set(id, []);
      fuentesPorRespuesta.get(id).push({
        articuloId: toNumber(fuente.articulo_id),
        titulo: fuente.titulo,
        similitud: toNumber(fuente.similitud),
      });
    }

    const calificacionesPorRespuesta = new Map();
    for (const calificacion of calificaciones) {
      const id = toNumber(calificacion.respuesta_id);
      if (!calificacionesPorRespuesta.has(id)) {
        calificacionesPorRespuesta.set(id, []);
      }
      calificacionesPorRespuesta.get(id).push({
        id: toNumber(calificacion.id),
        usuarioId: toNumber(calificacion.usuario_id),
        usuario: {
          id: toNumber(calificacion.usuario_id),
          nombre: calificacion.usuario_nombre,
        },
        puntuacion: toNumber(calificacion.puntuacion),
        comentario: calificacion.comentario ?? null,
        fecha: toIso(calificacion.fecha),
      });
    }

    return consultas.map((fila) => {
      const respuestaId = toNumber(fila.respuesta_id, null);
      const respuesta =
        respuestaId === null
          ? null
          : {
              respuestaId,
              texto: fila.texto,
              fecha: toIso(fila.respuesta_fecha),
              fuentes: fuentesPorRespuesta.get(respuestaId) ?? [],
              calificaciones:
                calificacionesPorRespuesta.get(respuestaId) ?? [],
            };
      return {
        consultaId: toNumber(fila.consulta_id),
        pregunta: fila.pregunta,
        fecha: toIso(fila.fecha),
        estado: fila.estado,
        respuesta,
      };
    });
  }

  async function calificarRespuesta(respuestaId, datos) {
    const [respuesta] = await db`
      SELECT r.id, q.usuario_id
      FROM respuestas_ia r
      JOIN consultas_ia q ON q.id = r.consulta_id
      WHERE r.id = ${respuestaId}
    `;
    if (!respuesta) {
      throw AppError.notFound(
        'RESPUESTA_NO_ENCONTRADA',
        'La respuesta indicada no existe.',
      );
    }

    let usuarioId = toNumber(datos.usuarioId ?? respuesta.usuario_id);
    if (datos.usuarioId !== undefined) {
      const [usuario] = await db`
        SELECT id FROM usuarios WHERE id = ${datos.usuarioId}
      `;
      if (!usuario) {
        throw AppError.badRequest(
          'USUARIO_INEXISTENTE',
          'El usuario que califica no existe.',
        );
      }
      usuarioId = toNumber(usuario.id);
    }

    const [calificacion] = await db`
      INSERT INTO calificaciones (respuesta_id, usuario_id, puntuacion, comentario)
      VALUES (${respuestaId}, ${usuarioId}, ${datos.puntuacion}, ${textoONull(datos.comentario)})
      ON CONFLICT (usuario_id, respuesta_id)
      DO UPDATE SET
        puntuacion = EXCLUDED.puntuacion,
        comentario = EXCLUDED.comentario,
        fecha = CURRENT_TIMESTAMP
      RETURNING id, respuesta_id, usuario_id, puntuacion, comentario, fecha
    `;

    return {
      id: toNumber(calificacion.id),
      respuestaId: toNumber(calificacion.respuesta_id),
      usuarioId: toNumber(calificacion.usuario_id),
      puntuacion: toNumber(calificacion.puntuacion),
      comentario: calificacion.comentario ?? null,
      fecha: toIso(calificacion.fecha),
    };
  }

  return {
    consultarAsistente,
    obtenerAsistenciasIncidente,
    calificarRespuesta,
  };
}

export const asistenteService = crearAsistenteService();

export const {
  consultarAsistente,
  obtenerAsistenciasIncidente,
  calificarRespuesta,
} = asistenteService;
