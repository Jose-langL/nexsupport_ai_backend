import { Router } from 'express';
import {
  actualizar,
  cambiarEstado,
  crear,
  listar,
  obtener,
  reindexar,
} from '../controllers/articulos.controller.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import {
  actualizarArticuloSchema,
  cambiarEstadoArticuloSchema,
  crearArticuloSchema,
  listarArticulosSchema,
  reindexarArticulosSchema,
} from '../schemas/articulo.schema.js';
import { idParamSchema } from '../schemas/common.schema.js';

const router = Router();

router.post(
  '/reindexar',
  requireRole('ADMINISTRADOR'),
  validate({ body: reindexarArticulosSchema }),
  reindexar,
);
router.post(
  '/',
  requireRole('ADMINISTRADOR'),
  validate({ body: crearArticuloSchema }),
  crear,
);
router.get('/', validate({ query: listarArticulosSchema }), listar);
router.get('/:id', validate({ params: idParamSchema }), obtener);
router.put(
  '/:id',
  requireRole('ADMINISTRADOR'),
  validate({ params: idParamSchema, body: actualizarArticuloSchema }),
  actualizar,
);
router.patch(
  '/:id/estado',
  requireRole('ADMINISTRADOR'),
  validate({ params: idParamSchema, body: cambiarEstadoArticuloSchema }),
  cambiarEstado,
);

export default router;
