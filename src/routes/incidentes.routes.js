import { Router } from 'express';
import {
  asistencias,
  cambiarEstado,
  crear,
  listar,
  obtener,
} from '../controllers/incidentes.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  actualizarEstadoIncidenteSchema,
  crearIncidenteSchema,
  listarIncidentesSchema,
} from '../schemas/incidente.schema.js';
import { idParamSchema } from '../schemas/common.schema.js';

const router = Router();

router.post('/', validate({ body: crearIncidenteSchema }), crear);
router.get('/', validate({ query: listarIncidentesSchema }), listar);
router.get(
  '/:id/asistencias',
  validate({ params: idParamSchema }),
  asistencias,
);
router.get('/:id', validate({ params: idParamSchema }), obtener);
router.patch(
  '/:id/estado',
  validate({
    params: idParamSchema,
    body: actualizarEstadoIncidenteSchema,
  }),
  cambiarEstado,
);

export default router;
