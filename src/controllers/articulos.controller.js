import {
  actualizarArticulo,
  cambiarEstadoArticulo,
  crearArticulo,
  listarArticulos,
  obtenerArticulo,
  reindexarArticulos,
} from '../services/articulos.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { resolverUsuarioId } from '../utils/identity.js';

export const crear = asyncHandler(async (req, res) => {
  const datos = {
    ...req.validated.body,
    autorId: resolverUsuarioId({
      usuario: req.usuario,
      solicitado: req.validated.body.autorId,
    }),
  };
  const { data, reindexacion } = await crearArticulo(datos);
  res.status(201).json({ data, reindexacion });
});

export const listar = asyncHandler(async (req, res) => {
  const { items, paginacion } = await listarArticulos(req.validated.query);
  res.json({ data: items, paginacion });
});

export const obtener = asyncHandler(async (req, res) => {
  const data = await obtenerArticulo(req.validated.params.id);
  res.json({ data });
});

export const actualizar = asyncHandler(async (req, res) => {
  const datos = { ...req.validated.body };
  if (datos.autorId !== undefined) {
    datos.autorId = resolverUsuarioId({
      usuario: req.usuario,
      solicitado: datos.autorId,
    });
  }
  const { data, reindexacion } = await actualizarArticulo(
    req.validated.params.id,
    datos,
  );
  res.json({ data, reindexacion });
});

export const cambiarEstado = asyncHandler(async (req, res) => {
  const { data, reindexacion } = await cambiarEstadoArticulo(
    req.validated.params.id,
    req.validated.body,
  );
  res.json({ data, reindexacion });
});

export const reindexar = asyncHandler(async (req, res) => {
  const data = await reindexarArticulos(req.validated.body);
  res.status(202).json({ data });
});
