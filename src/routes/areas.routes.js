import { Router } from 'express';
import { crear, listar } from '../controllers/areas.controller.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import {
  crearAreaSchema,
  listarAreasSchema,
} from '../schemas/usuario.schema.js';

const router = Router();

router.post(
  '/',
  requireRole('ADMINISTRADOR'),
  validate({ body: crearAreaSchema }),
  crear,
);
router.get('/', validate({ query: listarAreasSchema }), listar);

export default router;
