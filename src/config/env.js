import 'dotenv/config';

const errores = [];

function leerTexto(nombre, defecto, { requerido = false } = {}) {
  const valor = process.env[nombre];
  if (valor === undefined || valor === '') {
    if (requerido) {
      errores.push(`${nombre}: es obligatoria.`);
      return '';
    }
    return defecto;
  }
  return valor.trim();
}

function leerEntero(nombre, defecto, minimo, maximo) {
  const valor = process.env[nombre];
  if (valor === undefined || valor === '') return defecto;
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    errores.push(`${nombre}: debe ser un entero entre ${minimo} y ${maximo}.`);
    return defecto;
  }
  return numero;
}

function leerDecimal(nombre, defecto, minimo, maximo) {
  const valor = process.env[nombre];
  if (valor === undefined || valor === '') return defecto;
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < minimo || numero > maximo) {
    errores.push(`${nombre}: debe ser un numero entre ${minimo} y ${maximo}.`);
    return defecto;
  }
  return numero;
}

function leerOpcion(nombre, opciones, defecto) {
  const valor = leerTexto(nombre, defecto);
  if (!opciones.includes(valor)) {
    errores.push(`${nombre}: debe ser uno de ${opciones.join(', ')}.`);
    return defecto;
  }
  return valor;
}

function leerUrl(nombre, { requerido = false } = {}) {
  const valor = leerTexto(nombre, undefined, { requerido });
  if (!valor) return '';
  try {
    const url = new URL(valor);
    if (!['http:', 'https:'].includes(url.protocol)) {
      errores.push(`${nombre}: debe ser una URL http o https.`);
    }
  } catch {
    errores.push(`${nombre}: debe ser una URL valida.`);
  }
  return valor;
}

function leerSecreto(nombre, minimo = 32) {
  const valor = leerTexto(nombre, undefined, { requerido: true });
  if (valor && valor.length < minimo) {
    errores.push(`${nombre}: debe tener al menos ${minimo} caracteres.`);
  }
  return valor;
}

function leerExpiracion(nombre, defecto) {
  const valor = leerTexto(nombre, defecto);
  if (!/^\d+[smhd]$/.test(valor)) {
    errores.push(`${nombre}: usa un valor como 15m, 8h o 7d.`);
    return defecto;
  }
  return valor;
}

const n8nRagUrl = leerUrl('N8N_WEBHOOK_RAG_URL');
const n8nIndexUrl = leerUrl('N8N_WEBHOOK_INDEX_URL');
const n8nWebhookAuthToken =
  n8nRagUrl || n8nIndexUrl
    ? leerSecreto('N8N_WEBHOOK_AUTH_TOKEN', 32)
    : leerTexto('N8N_WEBHOOK_AUTH_TOKEN', '');

const env = {
  NODE_ENV: leerOpcion('NODE_ENV', ['development', 'test', 'production'], 'development'),
  PORT: leerEntero('PORT', 3000, 1, 65535),
  TRUST_PROXY_HOPS: leerEntero('TRUST_PROXY_HOPS', 0, 0, 5),
  LOG_LEVEL: leerOpcion(
    'LOG_LEVEL',
    ['error', 'warn', 'info', 'http', 'debug'],
    'info',
  ),
  CORS_ORIGIN: leerTexto('CORS_ORIGIN', 'http://localhost:5173'),
  DATABASE_URL: leerTexto('DATABASE_URL', undefined, { requerido: true }),
  N8N_WEBHOOK_RAG_URL: n8nRagUrl,
  N8N_WEBHOOK_INDEX_URL: n8nIndexUrl,
  N8N_WEBHOOK_AUTH_TOKEN: n8nWebhookAuthToken,
  N8N_TIMEOUT_MS: leerEntero('N8N_TIMEOUT_MS', 30000, 1000, 120000),
  RAG_SIMILARITY_THRESHOLD: leerDecimal('RAG_SIMILARITY_THRESHOLD', 0.68, 0, 1),
  RAG_TOP_K: leerEntero('RAG_TOP_K', 5, 3, 5),
  JWT_SECRET: leerSecreto('JWT_SECRET', 32),
  JWT_EXPIRES_IN: leerExpiracion('JWT_EXPIRES_IN', '8h'),
  BCRYPT_ROUNDS: leerEntero('BCRYPT_ROUNDS', 10, 8, 15),
  INTERNAL_API_TOKEN: leerSecreto('INTERNAL_API_TOKEN', 32),
  DB_POOL_MAX: leerEntero('DB_POOL_MAX', 10, 1, 50),
};

if (errores.length > 0) {
  console.error(
    `Configuracion invalida. Revisa .env o .env.example:\n${errores.join('\n')}`,
  );
  process.exit(1);
}

export { env };

export const corsOrigins = env.CORS_ORIGIN.split(',')
  .map((origen) => origen.trim().replace(/\/+$/, ''))
  .filter(Boolean);
