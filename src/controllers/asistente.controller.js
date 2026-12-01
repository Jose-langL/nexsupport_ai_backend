import { consultarAsistente } from '../services/asistente.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { resolverUsuarioId } from '../utils/identity.js';

export const consultar = asyncHandler(async (req, res) => {
  const datos = {
    ...req.validated.body,
    usuarioId: resolverUsuarioId({
      usuario: req.usuario,
      solicitado: req.validated.body.usuarioId,
    }),
  };
  const data = await consultarAsistente(datos);
  res.json({ data });
});
