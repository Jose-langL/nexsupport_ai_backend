import { crearArea, listarAreas } from '../services/usuarios.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const crear = asyncHandler(async (req, res) => {
  const data = await crearArea(req.validated.body);
  res.status(201).json({ data });
});

export const listar = asyncHandler(async (req, res) => {
  const { items, paginacion } = await listarAreas(req.validated.query);
  res.json({ data: items, paginacion });
});
