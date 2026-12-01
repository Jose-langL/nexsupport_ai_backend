import { matchedData, validationResult } from 'express-validator';
import { AppError } from '../errors/AppError.js';

const UBICACIONES = ['params', 'query', 'body'];

/**
 * Obtiene, para cada ubicacion, los campos que declaran las cadenas de
 * express-validator. Las cadenas sin campo (body()/query()) usan el comodin '*'
 * y no aportan nombres al contrato.
 */
function camposDeclarados(cadenas) {
  const declarados = {
    params: new Set(),
    query: new Set(),
    body: new Set(),
  };

  for (const cadena of cadenas) {
    const ubicaciones = cadena.builder?.locations ?? [];
    const campos = cadena.builder?.fields ?? [];
    for (const ubicacion of ubicaciones) {
      if (!declarados[ubicacion]) continue;
      for (const campo of campos) {
        if (campo === '*' || campo === '') continue;
        declarados[ubicacion].add(campo);
      }
    }
  }

  return declarados;
}

function rechazarCamposDesconocidos(req, declarados) {
  for (const ubicacion of UBICACIONES) {
    const permitidos = declarados[ubicacion];
    if (permitidos.size === 0) continue;

    const fuente = req[ubicacion];
    if (!fuente || typeof fuente !== 'object') continue;

    const desconocidos = Object.keys(fuente).filter(
      (campo) => !permitidos.has(campo),
    );
    if (desconocidos.length === 0) continue;

    const campos = {};
    for (const campo of desconocidos) {
      campos[campo] = [`El campo ${campo} no esta permitido.`];
    }
    throw AppError.badRequest(
      'VALIDACION_FALLIDA',
      'La peticion contiene datos invalidos.',
      { campos },
    );
  }
}

function recolectar(req, declarados) {
  const validados = {};
  for (const ubicacion of UBICACIONES) {
    const permitidos = declarados[ubicacion];
    const datos = matchedData(req, {
      locations: [ubicacion],
      includeOptionals: false,
    });
    const limpio = {};
    for (const [campo, valor] of Object.entries(datos)) {
      if (permitidos.has(campo)) limpio[campo] = valor;
    }
    validados[ubicacion] = limpio;
  }
  return validados;
}

/**
 * Ejecuta cadenas de express-validator, rechaza campos no declarados y deja en
 * req.validated solo los valores recortados y convertidos por los sanitizadores.
 */
export function validate(cadenas) {
  return async function validateRequest(req, _res, next) {
    try {
      const todas = [
        ...(cadenas.params ?? []),
        ...(cadenas.query ?? []),
        ...(cadenas.body ?? []),
      ];
      const declarados = camposDeclarados(todas);

      rechazarCamposDesconocidos(req, declarados);

      for (const cadena of todas) {
        await cadena.run(req);
      }

      const resultado = validationResult(req);
      if (!resultado.isEmpty()) {
        const campos = {};
        for (const error of resultado.array({ onlyFirstError: true })) {
          const clave = error.path || 'general';
          if (!campos[clave]) campos[clave] = [];
          campos[clave].push(error.msg);
        }
        throw AppError.badRequest(
          'VALIDACION_FALLIDA',
          'La peticion contiene datos invalidos.',
          { campos },
        );
      }

      req.validated = recolectar(req, declarados);
      next();
    } catch (error) {
      next(error);
    }
  };
}
