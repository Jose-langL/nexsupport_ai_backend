import { readFile } from 'node:fs/promises';
import { cerrarConexion, sql } from '../src/config/db.js';

const seedUrl = new URL('../database/seed.sql', import.meta.url);

async function main() {
  const contenido = await readFile(seedUrl, 'utf8');
  await sql.unsafe(contenido);
  console.log('Seed aplicado desde database/seed.sql.');
}

main()
  .catch((error) => {
    console.error('No se pudo aplicar el seed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrarConexion();
  });
