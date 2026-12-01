import {
  actualizarEstadoIncidente,
  consultarAsistenciasIncidente,
  crearIncidente,
  listarIncidentes,
  obtenerIncidente,
} from '../services/incidentes.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { resolverUsuarioId } from '../utils/identity.js';

export const crear = asyncHandler(async (req, res) => {
  const datos = {
    ...req.validated.body,
    usuarioId: resolverUsuarioId({
      usuario: req.usuario,
      solicitado: req.validated.body.usuarioId,
    }),
  };
  const data = await crearIncidente(datos);
  res.status(201).json({ data });
});

export const listar = asyncHandler(async (req, res) => {
  const { items, paginacion } = await listarIncidentes(req.validated.query);
  res.json({ data: items, paginacion });
});

export const obtener = asyncHandler(async (req, res) => {
  const data = await obtenerIncidente(req.validated.params.id);
  res.json({ data });
});

export const cambiarEstado = asyncHandler(async (req, res) => {
  const data = await actualizarEstadoIncidente(
    req.validated.params.id,
    req.validated.body.estado,
  );
  res.json({ data });
});

export const asistencias = asyncHandler(async (req, res) => {
  const data = await consultarAsistenciasIncidente(req.validated.params.id);
  res.json({ data });
});
