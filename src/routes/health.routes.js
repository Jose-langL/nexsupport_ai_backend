import { Router } from 'express';
import { verificar } from '../controllers/health.controller.js';

const router = Router();

router.get('/', verificar);

export default router;
