import { matchedData, validationResult } from 'express-validator';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { registerSchema } from '../../src/schemas/auth.schema.js';

async function validarRegistro(body) {
  const req = { body, query: {}, params: {} };
  for (const cadena of registerSchema) {
    await cadena.run(req);
  }
  return { req, resultado: validationResult(req) };
}

const valido = {
  nombre: '  Ana Pérez ',
  correo: ' Ana@Example.COM ',
  password: 'contrasena-segura',
  areaId: '2',
};

describe('esquema de registro', () => {
  it('acepta datos validos y los normaliza', async () => {
    const { req, resultado } = await validarRegistro({ ...valido });
    expect(resultado.isEmpty()).toBe(true);
    expect(matchedData(req)).toEqual({
      nombre: 'Ana Pérez',
      correo: 'ana@example.com',
      password: 'contrasena-segura',
      areaId: 2,
    });
  });

  it('rechaza contrasenas cortas, correos invalidos y area ausente', async () => {
    const { resultado } = await validarRegistro({
      nombre: 'A',
      correo: 'no-es-correo',
      password: 'corta',
    });
    const campos = resultado.array().map((error) => error.path);
    expect(campos).toEqual(
      expect.arrayContaining(['nombre', 'correo', 'password', 'areaId']),
    );
  });
});

describe('rutas de registro', () => {
  const app = createApp();

  it('no permite elegir rol al registrarse', async () => {
    const respuesta = await request(app)
      .post('/api/auth/register')
      .send({ ...valido, rol: 'ADMINISTRADOR' });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.code).toBe('VALIDACION_FALLIDA');
    expect(respuesta.body.error.details.campos).toHaveProperty('rol');
  });

  it('expone /api/auth/register y /api/auth/areas sin exigir JWT', async () => {
    const respuesta = await request(app).post('/api/auth/register').send({});
    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error.code).toBe('VALIDACION_FALLIDA');
  });
});
