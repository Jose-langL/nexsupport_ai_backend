import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => {
  const state = { handler: null, calls: [] };

  const sql = (strings, ...values) => {
    if (!Array.isArray(strings)) return { __lista: strings };
    const text = strings.join('?');
    state.calls.push({ text, values });
    const resultado = state.handler ? state.handler(text, values) : [];
    return Promise.resolve(resultado);
  };
  sql.begin = async (callback) => callback(sql);
  sql.unsafe = async () => [];
  sql.end = async () => {};

  return { state, sql };
});

vi.mock('../../src/config/db.js', () => ({
  sql: h.sql,
  default: h.sql,
  verificarConexion: vi.fn(),
  cerrarConexion: vi.fn(),
}));

vi.mock('../../src/clients/n8n.client.js', () => ({
  consultarRag: vi.fn(),
  dispararIndexacion: vi.fn(),
}));

import * as n8n from '../../src/clients/n8n.client.js';
import {
  consultarAsistente,
  deduplicarYFiltrar,
} from '../../src/services/asistente.service.js';

function handlerBase() {
  return (text) => {
    if (text.includes('SELECT id, usuario_id') && text.includes('FROM incidentes')) {
      return [{ id: 1, usuario_id: 1 }];
    }
    if (text.includes('INSERT INTO consultas_ia')) return [{ id: 10 }];
    if (text.includes('FROM articulos_conocimiento')) {
      return [{ id: 1, titulo: 'Falla intermitente de DNS corporativo' }];
    }
    if (text.includes('INSERT INTO respuestas_ia')) return [{ id: 20 }];
    if (text.includes('INSERT INTO fuentes_respuesta')) return [];
    if (text.includes('UPDATE consultas_ia')) return [];
    return [];
  };
}

describe('servicio del asistente RAG', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.state.calls = [];
    h.state.handler = handlerBase();
  });

  it('rechaza una descripcion vacia sin crear consulta ni llamar a n8n', async () => {
    await expect(
      consultarAsistente({ incidenteId: 1, descripcion: '   ' }),
    ).rejects.toMatchObject({
      code: 'DESCRIPCION_VACIA',
      statusCode: 400,
    });

    expect(n8n.consultarRag).not.toHaveBeenCalled();
    expect(h.state.calls).toHaveLength(0);
  });

  it('marca SIN_RESULTADOS cuando n8n no devuelve fuentes', async () => {
    n8n.consultarRag.mockResolvedValue({ estado: 'SIN_RESULTADOS', fuentes: [] });

    const resultado = await consultarAsistente({
      incidenteId: 1,
      descripcion: 'Impresora no documentada',
    });

    expect(resultado.estado).toBe('SIN_RESULTADOS');
    expect(resultado.fuentes).toEqual([]);
    expect(
      h.state.calls.some(
        (llamada) =>
          llamada.text.includes('UPDATE consultas_ia') &&
          llamada.text.includes("estado = 'SIN_RESULTADOS'"),
      ),
    ).toBe(true);
    expect(
      h.state.calls.some((llamada) => llamada.text.includes('INSERT INTO respuestas_ia')),
    ).toBe(false);
  });

  it('rechaza una respuesta vacia de n8n como formato invalido', async () => {
    n8n.consultarRag.mockResolvedValue({});

    await expect(
      consultarAsistente({
        incidenteId: 1,
        descripcion: 'La VPN no resuelve nombres internos',
      }),
    ).rejects.toMatchObject({
      code: 'N8N_RESPUESTA_INVALIDA',
      statusCode: 502,
    });
  });

  it('marca ERROR y responde 502 cuando n8n no esta disponible', async () => {
    n8n.consultarRag.mockRejectedValue({
      name: 'N8nError',
      code: 'N8N_INACCESIBLE',
      message: 'sin conexion',
    });

    await expect(
      consultarAsistente({
        incidenteId: 1,
        descripcion: 'La VPN no resuelve nombres internos',
      }),
    ).rejects.toMatchObject({
      code: 'ASISTENTE_NO_DISPONIBLE',
      statusCode: 502,
    });

    expect(
      h.state.calls.some(
        (llamada) =>
          llamada.text.includes('UPDATE consultas_ia') &&
          llamada.text.includes("estado = 'ERROR'"),
      ),
    ).toBe(true);
  });

  it('persiste respuesta y fuentes cuando el camino es exitoso', async () => {
    n8n.consultarRag.mockResolvedValue({
      estado: 'RESPONDIDA',
      solucionSugerida: 'Verifica el servicio DNS del controlador de dominio.',
      pasos: ['Verificar el servicio DNS.', 'Limpiar la cache del controlador.'],
      fuentes: [
        { articuloId: 1, similitud: 0.91 },
        { articuloId: 1, similitud: 0.95 },
        { articuloId: 2, similitud: 0.99 },
      ],
    });

    const resultado = await consultarAsistente({
      incidenteId: 1,
      descripcion: 'La VPN conecta pero no resuelve nombres internos.',
    });

    expect(resultado).toMatchObject({
      consultaId: 10,
      respuestaId: 20,
      estado: 'RESPONDIDA',
    });
    expect(resultado.fuentes).toEqual([
      {
        articuloId: 1,
        titulo: 'Falla intermitente de DNS corporativo',
        similitud: 0.95,
      },
    ]);
    expect(
      h.state.calls.some((llamada) => llamada.text.includes('INSERT INTO respuestas_ia')),
    ).toBe(true);
    expect(
      h.state.calls.some(
        (llamada) => llamada.text.includes('INSERT INTO fuentes_respuesta'),
      ),
    ).toBe(true);
  });
});

describe('deduplicarYFiltrar', () => {
  it('deduplica, aplica umbral y respeta topK', () => {
    const resultado = deduplicarYFiltrar(
      [
        { articuloId: 1, similitud: 0.8 },
        { articuloId: 1, similitud: 0.91 },
        { articuloId: 2, similitud: 0.5 },
        { articuloId: 3, similitud: 0.85 },
      ],
      [
        { id: 1, titulo: 'Uno' },
        { id: 2, titulo: 'Dos' },
        { id: 3, titulo: 'Tres' },
      ],
      0.68,
      2,
    );

    expect(resultado).toHaveLength(2);
    expect(resultado[0]).toMatchObject({ articuloId: 1, similitud: 0.91 });
    expect(resultado[1]).toMatchObject({ articuloId: 3, similitud: 0.85 });
  });
});
