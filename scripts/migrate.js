import { readdir, readFile } from 'node:fs/promises';
import { cerrarConexion, sql } from '../src/config/db.js';

const databaseUrl = new URL('../database/', import.meta.url);
const migrationsUrl = new URL('../database/migrations/', import.meta.url);
const legacyTables = [
  'areas',
  'usuarios',
  'categorias',
  'incidentes',
  'articulos_conocimiento',
  'consultas_ia',
  'respuestas_ia',
  'fuentes_respuesta',
  'calificaciones',
];

async function existeEsquemaCompleto(tx) {
  const [fila] = await tx`
    SELECT COUNT(*)::int AS cantidad
    FROM unnest(${tx.array(legacyTables)}::text[]) AS nombre
    WHERE to_regclass('public.' || nombre) IS NOT NULL
  `;
  const cantidad = Number(fila.cantidad);
  if (cantidad > 0 && cantidad < legacyTables.length) {
    throw new Error(
      `El esquema existente está incompleto (${cantidad}/${legacyTables.length} tablas). ` +
        'Revisa la base antes de ejecutar migraciones.',
    );
  }
  return cantidad === legacyTables.length;
}

async function cargarMigraciones() {
  const archivos = (await readdir(migrationsUrl))
    .filter((archivo) => /^\d{3}_[a-z0-9_]+\.sql$/.test(archivo))
    .sort();
  const inicial = await readFile(new URL('schema.sql', databaseUrl), 'utf8');
  return [
    { version: '001_initial_schema', contenido: inicial, baseline: true },
    ...await Promise.all(
      archivos.map(async (archivo) => ({
        version: archivo.replace(/\.sql$/, ''),
        contenido: await readFile(new URL(archivo, migrationsUrl), 'utf8'),
        baseline: false,
      })),
    ),
  ];
}

async function aplicarMigracion(migracion) {
  return sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(731904228)`;
    const [aplicada] = await tx`
      SELECT 1 FROM schema_migrations WHERE version = ${migracion.version}
    `;
    if (aplicada) return false;

    if (migracion.baseline && await existeEsquemaCompleto(tx)) {
      console.log('Esquema previo completo detectado; se registra la migración inicial.');
    } else {
      await tx.unsafe(migracion.contenido);
    }

    await tx`
      INSERT INTO schema_migrations (version) VALUES (${migracion.version})
    `;
    return true;
  });
}

async function main() {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const migraciones = await cargarMigraciones();
  for (const migracion of migraciones) {
    const aplicada = await aplicarMigracion(migracion);
    console.log(
      `${aplicada ? 'Aplicada' : 'Ya aplicada'}: ${migracion.version}`,
    );
  }
}

main()
  .catch((error) => {
    console.error('No se pudieron aplicar las migraciones.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrarConexion();
  });
