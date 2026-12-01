import {
  obtenerCalificaciones,
  obtenerDashboard,
  obtenerEfectividadRag,
  obtenerPorCategoria,
  obtenerResumen,
  obtenerTendenciaSemanal,
} from '../services/analitica.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const resumen = asyncHandler(async (req, res) => {
  res.json({ data: await obtenerResumen(req.validated.query) });
});

export const tendenciaSemanal = asyncHandler(async (req, res) => {
  res.json({ data: await obtenerTendenciaSemanal(req.validated.query) });
});

export const porCategoria = asyncHandler(async (req, res) => {
  res.json({ data: await obtenerPorCategoria(req.validated.query) });
});

export const rag = asyncHandler(async (req, res) => {
  res.json({ data: await obtenerEfectividadRag(req.validated.query) });
});

export const calificaciones = asyncHandler(async (req, res) => {
  res.json({ data: await obtenerCalificaciones(req.validated.query) });
});

export const dashboard = asyncHandler(async (req, res) => {
  res.json({ data: await obtenerDashboard(req.validated.query) });
});
