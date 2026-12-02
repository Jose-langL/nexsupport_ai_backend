import { Router } from 'express';
import { login, me } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/requireAuth.js';
import { limitadorLogin } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import { loginSchema } from '../schemas/auth.schema.js';

const router = Router();

router.post('/login', limitadorLogin, validate({ body: loginSchema }), login);
router.get('/me', requireAuth, me);

export default router;
