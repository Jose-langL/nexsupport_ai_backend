import { cerrarConexion, sql } from '../src/config/db.js';
import { hashPassword } from '../src/utils/hash.js';

const nombre = process.env.ADMIN_BOOTSTRAP_NAME?.trim();
const correo = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;

function validarDatos() {
  if (!nombre || nombre.length < 2 || nombre.length > 120) {
    throw new Error('ADMIN_BOOTSTRAP_NAME must contain between 2 and 120 characters.');
  }
  if (!correo || correo.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new Error('ADMIN_BOOTSTRAP_EMAIL must be a valid email address.');
  }
  if (
    !password ||
    password.length < 16 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new Error(
      'ADMIN_BOOTSTRAP_PASSWORD must contain at least 16 characters and no more than 72 UTF-8 bytes.',
    );
  }
}

async function main() {
  validarDatos();
  const passwordHash = await hashPassword(password);

  const creado = await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(782314905)`;

    const [administrador] = await tx`
      SELECT id FROM usuarios WHERE rol = 'ADMINISTRADOR' LIMIT 1
    `;
    if (administrador) return false;

    const [usuarioExistente] = await tx`
      SELECT id FROM usuarios WHERE correo = ${correo} LIMIT 1
    `;
    if (usuarioExistente) {
      throw new Error('The requested email already belongs to a non-admin user.');
    }

    const [area] = await tx`
      INSERT INTO areas (nombre)
      VALUES ('TI')
      ON CONFLICT (nombre) DO UPDATE SET activo = TRUE
      RETURNING id
    `;

    await tx`
      INSERT INTO usuarios (nombre, correo, password_hash, rol, area_id, activo)
      VALUES (${nombre}, ${correo}, ${passwordHash}, 'ADMINISTRADOR', ${area.id}, TRUE)
    `;
    return true;
  });

  console.log(
    creado
      ? 'Initial administrator created. Remove the bootstrap credentials from the environment.'
      : 'An administrator already exists; no changes were made.',
  );
}

main()
  .catch((error) => {
    console.error('Admin bootstrap failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cerrarConexion();
  });
