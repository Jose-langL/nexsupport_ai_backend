import { obtenerArticulosElegibles } from '../services/articulos.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const articulosElegibles = asyncHandler(async (_req, res) => {
  const data = await obtenerArticulosElegibles();
  res.json({ data });
});
