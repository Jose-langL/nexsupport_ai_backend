import { Router } from 'express';
import {
  crear,
  listar,
  obtener,
} from '../controllers/categorias.controller.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { idParamSchema } from '../schemas/common.schema.js';
import {
  crearCategoriaSchema,
  listarCategoriasSchema,
} from '../schemas/categoria.schema.js';

const router = Router();

router.post(
  '/',
  requireRole('ADMINISTRADOR'),
  validate({ body: crearCategoriaSchema }),
  crear,
);
router.get('/', validate({ query: listarCategoriasSchema }), listar);
router.get('/:id', validate({ params: idParamSchema }), obtener);

export default router;
