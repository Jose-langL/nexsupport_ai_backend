import { readFile } from 'node:fs/promises';
import { cerrarConexion, sql } from '../src/config/db.js';

const schemaUrl = new URL('../database/schema.sql', import.meta.url);

async function main() {
  const [estado] = await sql`
    SELECT to_regclass('public.incidentes') IS NOT NULL AS existe
  `;

  if (estado?.existe) {
    console.log('El esquema ya esta aplicado. No se hicieron cambios.');
    return;
  }

  const contenido = await readFile(schemaUrl, 'utf8');
  await sql.unsafe(contenido);
  console.log('Esquema aplicado desde database/schema.sql.');
}

main()
  .catch((error) => {
    console.error('No se pudo aplicar el esquema.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrarConexion();
  });
