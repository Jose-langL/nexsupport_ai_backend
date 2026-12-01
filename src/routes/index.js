import { Router } from 'express';
import analiticaRoutes from './analitica.routes.js';
import areasRoutes from './areas.routes.js';
import articulosRoutes from './articulos.routes.js';
import asistenteRoutes from './asistente.routes.js';
import authRoutes from './auth.routes.js';
import categoriasRoutes from './categorias.routes.js';
import healthRoutes from './health.routes.js';
import incidentesRoutes from './incidentes.routes.js';
import internalRoutes from './internal.routes.js';
import respuestasRoutes from './respuestas.routes.js';
import usuariosRoutes from './usuarios.routes.js';
import { requireAuth } from '../middlewares/requireAuth.js';

const router = Router();

// Publicos: salud, login y el endpoint interno que consume n8n con su token.
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/internal', internalRoutes);

// El resto de la API exige JWT valido. Se monta por grupo para que una ruta
// inexistente siga devolviendo 404 RUTA_NO_ENCONTRADA y no 401.
router.use('/incidentes', requireAuth, incidentesRoutes);
router.use('/articulos', requireAuth, articulosRoutes);
router.use('/asistente', requireAuth, asistenteRoutes);
router.use('/respuestas', requireAuth, respuestasRoutes);
router.use('/analitica', requireAuth, analiticaRoutes);
router.use('/categorias', requireAuth, categoriasRoutes);
router.use('/usuarios', requireAuth, usuariosRoutes);
router.use('/areas', requireAuth, areasRoutes);

export default router;
