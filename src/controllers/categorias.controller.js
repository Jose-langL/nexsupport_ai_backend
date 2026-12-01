import {
  crearCategoria,
  listarCategorias,
  obtenerCategoria,
} from '../services/categorias.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const crear = asyncHandler(async (req, res) => {
  const data = await crearCategoria(req.validated.body);
  res.status(201).json({ data });
});

export const listar = asyncHandler(async (req, res) => {
  const { items, paginacion } = await listarCategorias(req.validated.query);
  res.json({ data: items, paginacion });
});

export const obtener = asyncHandler(async (req, res) => {
  const data = await obtenerCategoria(req.validated.params.id);
  res.json({ data });
});
