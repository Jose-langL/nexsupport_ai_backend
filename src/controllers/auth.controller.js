import { iniciarSesion } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const login = asyncHandler(async (req, res) => {
  const data = await iniciarSesion(req.validated.body);
  res.json({ data });
});

export const me = (req, res) => {
  res.json({ data: req.usuario });
};
