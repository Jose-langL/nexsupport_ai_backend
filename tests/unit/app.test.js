import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';

describe('app HTTP', () => {
  it('devuelve RUTA_NO_ENCONTRADA con el formato de error estable', async () => {
    const respuesta = await request(app).get('/api/ruta-inexistente');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toMatchObject({
      error: {
        code: 'RUTA_NO_ENCONTRADA',
      },
    });
  });

  it('redirige la raiz a la documentacion de la API', async () => {
    const respuesta = await request(app).get('/');
    expect(respuesta.status).toBe(302);
    expect(respuesta.headers.location).toBe('/api/docs');
  });

  it('expone la especificacion OpenAPI', async () => {
    const respuesta = await request(app).get('/api/openapi.json');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.openapi).toBe('3.0.3');
    expect(respuesta.body.paths['/incidentes']).toBeDefined();
    expect(respuesta.body.paths['/auth/login'].post.security).toEqual([]);
    expect(respuesta.body.security).toEqual([{ bearerAuth: [] }]);
    expect(respuesta.body.components.securitySchemes.bearerAuth).toBeDefined();
    expect(respuesta.body.paths['/articulos/reindexar'].post.responses[200])
      .toBeDefined();
  });

  it('aplica cabeceras de seguridad y oculta x-powered-by', async () => {
    const respuesta = await request(app).get('/api/ruta-inexistente');

    expect(respuesta.headers['x-content-type-options']).toBe('nosniff');
    expect(respuesta.headers['x-frame-options']).toBe('DENY');
    expect(respuesta.headers['referrer-policy']).toBe('no-referrer');
    expect(respuesta.headers['content-security-policy']).toContain(
      "default-src 'self'",
    );
    expect(respuesta.headers['x-powered-by']).toBeUndefined();
  });
});
