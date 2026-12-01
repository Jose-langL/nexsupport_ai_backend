import { AppError } from '../errors/AppError.js';

/**
 * Resuelve a nombre de quien se registra una accion. Sin id explicito se usa el
 * usuario del token; un ADMINISTRADOR puede indicar otro usuario y un USUARIO no.
 */
export function resolverUsuarioId({ usuario, solicitado }) {
  if (solicitado === undefined || solicitado === null) return usuario.id;

  const id = Number(solicitado);
  if (id === Number(usuario.id)) return usuario.id;

  if (usuario.rol === 'ADMINISTRADOR') return id;

  throw AppError.forbidden(
    'USUARIO_NO_AUTORIZADO',
    'No puedes operar en nombre de otro usuario.',
  );
}
