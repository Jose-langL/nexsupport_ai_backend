import { Router } from 'express';
import { consultar } from '../controllers/asistente.controller.js';
import { validate } from '../middlewares/validate.js';
import { consultarAsistenteSchema } from '../schemas/asistente.schema.js';

const router = Router();

router.post('/consultar', validate({ body: consultarAsistenteSchema }), consultar);

export default router;
