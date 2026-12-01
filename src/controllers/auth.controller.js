import { iniciarSesion } from '../services/auth.service.js';
import { crearUsuario, listarAreas } from '../services/usuarios.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const login = asyncHandler(async (req, res) => {
  const data = await iniciarSesion(req.validated.body);
  res.json({ data });
});

export const me = (req, res) => {
  res.json({ data: req.usuario });
};

export const register = asyncHandler(async (req, res) => {
  const { nombre, correo, password, areaId } = req.validated.body;
  await crearUsuario({ nombre, correo, password, areaId, rol: 'USUARIO', activo: true });
  const data = await iniciarSesion({ correo, password });
  res.status(201).json({ data });
});

export const registrationAreas = asyncHandler(async (_req, res) => {
  const { items } = await listarAreas({ page: 1, limit: 100, activo: true });
  res.json({ data: items.map(({ id, nombre }) => ({ id, nombre })) });
});
