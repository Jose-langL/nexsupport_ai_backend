import { env } from '../config/env.js';
import { N8nError } from './n8n.error.js';

async function postJson(url, payload) {
  const controller = new AbortController();
  const temporizador = setTimeout(() => controller.abort(), env.N8N_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(env.N8N_WEBHOOK_AUTH_TOKEN
          ? { 'x-n8n-webhook-token': env.N8N_WEBHOOK_AUTH_TOKEN }
          : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const texto = await response.text();
    let cuerpo = null;

    if (texto) {
      try {
        cuerpo = JSON.parse(texto);
      } catch {
        throw new N8nError(
          'N8N_RESPUESTA_INVALIDA',
          'n8n devolvio una respuesta que no es JSON valido.',
          { status: response.status },
        );
      }
    }

    if (!response.ok) {
      throw new N8nError('N8N_HTTP_ERROR', `n8n respondio con HTTP ${response.status}.`, {
        status: response.status,
        respuesta: cuerpo,
      });
    }

    return cuerpo;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new N8nError('N8N_TIMEOUT', 'n8n supero el tiempo de espera configurado.');
    }
    if (error instanceof N8nError) throw error;
    throw new N8nError('N8N_INACCESIBLE', 'No fue posible contactar a n8n.', {
      causa: error.message,
    });
  } finally {
    clearTimeout(temporizador);
  }
}

export function consultarRag(payload) {
  return postJson(env.N8N_WEBHOOK_RAG_URL, payload);
}

export function dispararIndexacion(payload) {
  return postJson(env.N8N_WEBHOOK_INDEX_URL, payload);
}
