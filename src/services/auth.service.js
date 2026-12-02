import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { sql } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';
import { mapUsuario } from '../utils/mappers.js';
import { hashPassword, verifyPassword } from '../utils/hash.js';

const EMISOR = 'next-support';
const AUDIENCIA = 'next-support-api';
const passwordHashDummy = hashPassword(randomBytes(32).toString('hex'));

export async function obtenerUsuarioActivo(id) {
  const [fila] = await sql`
    SELECT
      u.id, u.nombre, u.correo, u.rol, u.area_id, u.activo, u.creado_en,
      a.nombre AS area_nombre
    FROM usuarios u
    JOIN areas a ON a.id = u.area_id
    WHERE u.id = ${id} AND u.activo = TRUE AND a.activo = TRUE
  `;
  return fila ? mapUsuario(fila) : null;
}

export async function iniciarSesion({ correo, password }) {
  const [fila] = await sql`
    SELECT
      u.id, u.nombre, u.correo, u.password_hash, u.rol, u.area_id,
      u.activo, u.creado_en, a.nombre AS area_nombre, a.activo AS area_activa
    FROM usuarios u
    JOIN areas a ON a.id = u.area_id
    WHERE u.correo = ${correo}
  `;

  const credencialesInvalidas = () =>
    AppError.unauthorized(
      'CREDENCIALES_INVALIDAS',
      'El correo o la contrasena no son correctos.',
    );

  const hash = fila?.password_hash ?? (await passwordHashDummy);
  const coincide = await verifyPassword(password, hash);
  if (!fila || !coincide || !fila.activo || !fila.area_activa) {
    throw credencialesInvalidas();
  }

  const usuario = mapUsuario(fila);
  const token = jwt.sign(
    { sub: String(usuario.id), rol: usuario.rol, correo: usuario.correo },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN,
      issuer: EMISOR,
      audience: AUDIENCIA,
    },
  );
  const decodificado = jwt.decode(token);

  return {
    token,
    tokenType: 'Bearer',
    expiraEn: new Date(decodificado.exp * 1000).toISOString(),
    usuario,
  };
}

export { EMISOR, AUDIENCIA };
