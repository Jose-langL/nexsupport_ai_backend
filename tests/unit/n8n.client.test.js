import { afterEach, describe, expect, it, vi } from 'vitest';
import { consultarRag } from '../../src/clients/n8n.client.js';

describe('cliente n8n', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('envia el token compartido en la cabecera del webhook', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '{"estado":"SIN_RESULTADOS"}',
    });
    vi.stubGlobal('fetch', fetchMock);

    await consultarRag({ incidenteId: 1 });

    expect(fetchMock).toHaveBeenCalledWith(
      process.env.N8N_WEBHOOK_RAG_URL,
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-n8n-webhook-token': process.env.N8N_WEBHOOK_AUTH_TOKEN,
        }),
      }),
    );
  });
});
