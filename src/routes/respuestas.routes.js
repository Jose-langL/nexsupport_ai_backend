import { Router } from 'express';
import { calificar } from '../controllers/respuestas.controller.js';
import { validate } from '../middlewares/validate.js';
import { calificarRespuestaSchema } from '../schemas/asistente.schema.js';
import { idParamSchema } from '../schemas/common.schema.js';

const router = Router();

router.post(
  '/:id/calificaciones',
  validate({ params: idParamSchema, body: calificarRespuestaSchema }),
  calificar,
);

export default router;
