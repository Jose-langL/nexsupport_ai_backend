import { Router } from 'express';
import { articulosElegibles } from '../controllers/internal.controller.js';
import { requireInternalToken } from '../middlewares/requireInternalToken.js';

const router = Router();

router.get('/articulos-elegibles', requireInternalToken, articulosElegibles);

export default router;
