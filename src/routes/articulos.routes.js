import { Router } from 'express';
import {
  actualizar,
  cambiarEstado,
  crear,
  listar,
  obtener,
  reindexar,
} from '../controllers/articulos.controller.js';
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
  validate({ body: reindexarArticulosSchema }),
  reindexar,
);
router.post('/', validate({ body: crearArticuloSchema }), crear);
router.get('/', validate({ query: listarArticulosSchema }), listar);
router.get('/:id', validate({ params: idParamSchema }), obtener);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: actualizarArticuloSchema }),
  actualizar,
);
router.patch(
  '/:id/estado',
  validate({ params: idParamSchema, body: cambiarEstadoArticuloSchema }),
  cambiarEstado,
);

export default router;
