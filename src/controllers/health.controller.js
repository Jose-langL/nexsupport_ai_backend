import { estadoSalud } from '../services/health.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const verificar = asyncHandler(async (_req, res) => {
  const data = await estadoSalud();
  res.json({ data });
});
