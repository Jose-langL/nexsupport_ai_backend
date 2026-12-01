import { Router } from 'express';
import { login, me, register, registrationAreas } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/requireAuth.js';
import { limitadorLogin, limitadorRegistro } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import { loginSchema, registerSchema } from '../schemas/auth.schema.js';

const router = Router();

router.post('/login', limitadorLogin, validate({ body: loginSchema }), login);
router.get('/areas', registrationAreas);
router.post('/register', limitadorRegistro, validate({ body: registerSchema }), register);
router.get('/me', requireAuth, me);

export default router;
