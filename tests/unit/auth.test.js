import { matchedData, validationResult } from 'express-validator';
import { describe, expect, it } from 'vitest';
import { requireAuth } from '../../src/middlewares/requireAuth.js';
import { loginSchema } from '../../src/schemas/auth.schema.js';
import { hashPassword, verifyPassword } from '../../src/utils/hash.js';
import { resolverUsuarioId } from '../../src/utils/identity.js';

function ejecutarMiddleware(req) {
  return new Promise((resolve) => {
    requireAuth(req, {}, (error) => resolve(error));
  });
}

async function ejecutarLogin(body) {
  const req = { body, query: {}, params: {} };
  for (const cadena of loginSchema) {
    await cadena.run(req);
  }
  return { req, resultado: validationResult(req) };
}

describe('hash de contrasenas', () => {
  it('genera un hash bcrypt y verifica la contrasena correcta', async () => {
    const hash = await hashPassword('NextSupport#2026');

    expect(hash.startsWith('$2')).toBe(true);
    expect(await verifyPassword('NextSupport#2026', hash)).toBe(true);
    expect(await verifyPassword('otra-clave', hash)).toBe(false);
  });

  it('rechaza hashes que no son bcrypt', async () => {
    expect(await verifyPassword('cualquiera', 'scrypt$abc$def')).toBe(false);
    expect(await verifyPassword('cualquiera', null)).toBe(false);
  });
});

describe('middleware requireAuth', () => {
  it('rechaza una peticion sin cabecera Authorization', async () => {
    const error = await ejecutarMiddleware({ get: () => undefined });

    expect(error).toBeDefined();
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('NO_AUTENTICADO');
  });

  it('rechaza un token con formato o firma invalida', async () => {
    const error = await ejecutarMiddleware({
      get: (nombre) =>
        nombre === 'authorization' ? 'Bearer token-invalido' : undefined,
    });

    expect(error).toBeDefined();
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('TOKEN_INVALIDO');
  });
});

describe('identidad autenticada', () => {
  it('usa el usuario del token cuando no se envia otro id', () => {
    expect(
      resolverUsuarioId({ usuario: { id: 3, rol: 'USUARIO' }, solicitado: undefined }),
    ).toBe(3);
  });

  it('impide que un USUARIO opere en nombre de otro', () => {
    expect(() =>
      resolverUsuarioId({ usuario: { id: 3, rol: 'USUARIO' }, solicitado: 2 }),
    ).toThrow(/no puedes operar/i);
  });

  it('permite que un ADMINISTRADOR indique otro usuario', () => {
    expect(
      resolverUsuarioId({
        usuario: { id: 1, rol: 'ADMINISTRADOR' },
        solicitado: 3,
      }),
    ).toBe(3);
  });
});

describe('validacion de login', () => {
  it('normaliza el correo a minusculas', async () => {
    const { req, resultado } = await ejecutarLogin({
      correo: 'Ana.Morales@Example.com',
      password: 'NextSupport#2026',
    });

    expect(resultado.isEmpty()).toBe(true);
    expect(matchedData(req, { locations: ['body'] }).correo).toBe(
      'ana.morales@example.com',
    );
  });

  it('rechaza un correo invalido', async () => {
    const { resultado } = await ejecutarLogin({
      correo: 'no-es-un-correo',
      password: 'NextSupport#2026',
    });

    expect(resultado.isEmpty()).toBe(false);
  });
});
