import { matchedData, validationResult } from 'express-validator';
import { describe, expect, it } from 'vitest';
import { validate } from '../../src/middlewares/validate.js';
import {
  actualizarEstadoIncidenteSchema,
  crearIncidenteSchema,
  listarIncidentesSchema,
} from '../../src/schemas/incidente.schema.js';
import {
  actualizarArticuloSchema,
  cambiarEstadoArticuloSchema,
  crearArticuloSchema,
  listarArticulosSchema,
  reindexarArticulosSchema,
} from '../../src/schemas/articulo.schema.js';
import { calificarRespuestaSchema } from '../../src/schemas/asistente.schema.js';
import { loginSchema } from '../../src/schemas/auth.schema.js';
import { crearUsuarioSchema } from '../../src/schemas/usuario.schema.js';

const incidenteValido = {
  titulo: 'Sin acceso a la red corporativa',
  descripcion: 'El usuario no puede acceder a los recursos internos desde su equipo.',
  categoriaId: 1,
  prioridad: 'ALTA',
  usuarioId: 2,
};

async function ejecutar(cadenas, peticion) {
  const req = { body: {}, query: {}, params: {}, ...peticion };
  for (const cadena of cadenas) {
    await cadena.run(req);
  }
  return { req, resultado: validationResult(req) };
}

function mensajes(resultado) {
  return resultado.array().map((error) => error.msg);
}

// Ejecuta el middleware real para comprobar el contrato (campos permitidos y
// req.validated), no solo las cadenas de express-validator.
function validar(cadenas, peticion) {
  const req = { body: {}, query: {}, params: {}, ...peticion };
  return new Promise((resolve) => {
    validate(cadenas)(req, {}, (error) => resolve({ req, error }));
  });
}

describe('validacion de incidentes', () => {
  it('acepta un incidente valido y convierte los ids', async () => {
    const { req, resultado } = await ejecutar(crearIncidenteSchema, {
      body: { ...incidenteValido, categoriaId: '1', usuarioId: '2' },
    });

    expect(resultado.isEmpty()).toBe(true);
    expect(req.body.categoriaId).toBe(1);
    expect(req.body.usuarioId).toBe(2);
    expect(matchedData(req, { locations: ['body'] })).toMatchObject({
      titulo: incidenteValido.titulo,
      categoriaId: 1,
      usuarioId: 2,
    });
  });

  it('rechaza prioridad fuera del catalogo', async () => {
    const { resultado } = await ejecutar(crearIncidenteSchema, {
      body: { ...incidenteValido, prioridad: 'URGENTE' },
    });
    expect(resultado.isEmpty()).toBe(false);
    expect(mensajes(resultado).join(' ')).toContain('prioridad');
  });

  it('rechaza campos desconocidos', async () => {
    const { error } = await validar(
      { body: crearIncidenteSchema },
      { body: { ...incidenteValido, desconocido: true } },
    );
    expect(error).toBeDefined();
    expect(error.code).toBe('VALIDACION_FALLIDA');
    expect(JSON.stringify(error.details.campos)).toContain('desconocido');
  });

  it('deja en req.validated los campos convertidos y nada mas', async () => {
    const { req, error } = await validar(
      { body: crearIncidenteSchema },
      { body: { ...incidenteValido, categoriaId: '1', usuarioId: '2' } },
    );
    expect(error).toBeUndefined();
    expect(req.validated.body).toEqual({
      ...incidenteValido,
      categoriaId: 1,
      usuarioId: 2,
    });
  });

  it('rechaza un rango de fechas invertido', async () => {
    const { resultado } = await ejecutar(listarIncidentesSchema, {
      query: { fechaInicio: '2026-11-30', fechaFin: '2026-11-01' },
    });
    expect(resultado.isEmpty()).toBe(false);
    expect(mensajes(resultado).join(' ')).toContain('posterior');
  });

  it('rechaza una fecha inexistente', async () => {
    const { resultado } = await ejecutar(listarIncidentesSchema, {
      query: { fechaInicio: '2026-02-30' },
    });
    expect(resultado.isEmpty()).toBe(false);
  });

  it('aplica page=1 y limit=20 por defecto', async () => {
    const { req, resultado } = await ejecutar(listarIncidentesSchema, {
      query: {},
    });
    expect(resultado.isEmpty()).toBe(true);
    expect(matchedData(req, { locations: ['query'] })).toEqual({
      page: 1,
      limit: 20,
    });
  });

  it('rechaza limit mayor a 100', async () => {
    const { resultado } = await ejecutar(listarIncidentesSchema, {
      query: { limit: '1000' },
    });
    expect(resultado.isEmpty()).toBe(false);
  });

  it('rechaza estados desconocidos al cambiar estado', async () => {
    const { resultado } = await ejecutar(actualizarEstadoIncidenteSchema, {
      body: { estado: 'PAUSADO' },
    });
    expect(resultado.isEmpty()).toBe(false);
  });
});

describe('validacion de articulos', () => {
  const articuloValido = {
    titulo: 'VPN sin conexion',
    problema: 'El cliente VPN rechaza la conexion.',
    sintomas: 'Error de certificado vencido.',
    causa: 'Certificado del gateway vencido.',
    solucion: 'Renovar el certificado y reiniciar el servicio.',
  };

  it('acepta un articulo valido sin campos opcionales', async () => {
    const { resultado } = await ejecutar(crearArticuloSchema, {
      body: articuloValido,
    });
    expect(resultado.isEmpty()).toBe(true);
  });

  it('rechaza un PATCH de estado vacio', async () => {
    const { resultado } = await ejecutar(cambiarEstadoArticuloSchema, {
      body: {},
    });
    expect(resultado.isEmpty()).toBe(false);
  });

  it('rechaza una actualizacion sin campos', async () => {
    const { resultado } = await ejecutar(actualizarArticuloSchema, {
      body: {},
    });
    expect(resultado.isEmpty()).toBe(false);
  });

  it('rechaza campos desconocidos al reindexar', async () => {
    const { error } = await validar(
      { body: reindexarArticulosSchema },
      { body: { articuloId: 1, desconocido: true } },
    );
    expect(error).toBeDefined();
    expect(error.code).toBe('VALIDACION_FALLIDA');
    expect(JSON.stringify(error.details.campos)).toContain('desconocido');
  });

  it('convierte soloElegibles=true a booleano', async () => {
    const { req, resultado } = await ejecutar(listarArticulosSchema, {
      query: { soloElegibles: 'true' },
    });
    expect(resultado.isEmpty()).toBe(true);
    expect(matchedData(req, { locations: ['query'] }).soloElegibles).toBe(true);
  });
});

describe('validacion de contrasenas bcrypt', () => {
  it('rechaza contrasenas de login que exceden 72 bytes UTF-8', async () => {
    const { resultado } = await ejecutar(loginSchema, {
      body: { correo: 'user@example.com', password: 'á'.repeat(37) },
    });
    expect(resultado.isEmpty()).toBe(false);
    expect(mensajes(resultado).join(' ')).toContain('72 bytes');
  });

  it('rechaza contrasenas de alta de usuario que exceden 72 bytes UTF-8', async () => {
    const { resultado } = await ejecutar(crearUsuarioSchema, {
      body: {
        nombre: 'Usuario Prueba',
        correo: 'user@example.com',
        password: 'á'.repeat(37),
        areaId: 1,
      },
    });
    expect(resultado.isEmpty()).toBe(false);
    expect(mensajes(resultado).join(' ')).toContain('72 bytes');
  });
});

describe('validacion de calificaciones', () => {
  it.each([0, 6, 4.5, '5'])('rechaza la puntuacion %s', async (puntuacion) => {
    const { resultado } = await ejecutar(calificarRespuestaSchema, {
      body: { puntuacion },
    });
    expect(resultado.isEmpty()).toBe(false);
  });

  it('acepta una puntuacion entera de 1 a 5', async () => {
    const { resultado } = await ejecutar(calificarRespuestaSchema, {
      body: { puntuacion: 5, comentario: 'Util' },
    });
    expect(resultado.isEmpty()).toBe(true);
  });
});
