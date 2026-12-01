import {
  crearUsuario,
  listarUsuarios,
  obtenerUsuario,
} from '../services/usuarios.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const crear = asyncHandler(async (req, res) => {
  const data = await crearUsuario(req.validated.body);
  res.status(201).json({ data });
});

export const listar = asyncHandler(async (req, res) => {
  const { items, paginacion } = await listarUsuarios(req.validated.query);
  res.json({ data: items, paginacion });
});

export const obtener = asyncHandler(async (req, res) => {
  const data = await obtenerUsuario(req.validated.params.id);
  res.json({ data });
});
