import { Router } from 'express';
import {
  calificaciones,
  dashboard,
  porCategoria,
  rag,
  resumen,
  tendenciaSemanal,
} from '../controllers/analitica.controller.js';
import { validate } from '../middlewares/validate.js';
import { filtrosAnaliticaSchema } from '../schemas/analitica.schema.js';

const router = Router();
const validarFiltros = validate({ query: filtrosAnaliticaSchema });

router.get('/resumen', validarFiltros, resumen);
router.get('/tendencia-semanal', validarFiltros, tendenciaSemanal);
router.get('/por-categoria', validarFiltros, porCategoria);
router.get('/rag', validarFiltros, rag);
router.get('/calificaciones', validarFiltros, calificaciones);
router.get('/dashboard', validarFiltros, dashboard);

export default router;
