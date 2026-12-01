import { Router } from 'express';
import {
  crear,
  listar,
  obtener,
} from '../controllers/usuarios.controller.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { idParamSchema } from '../schemas/common.schema.js';
import {
  crearUsuarioSchema,
  listarUsuariosSchema,
} from '../schemas/usuario.schema.js';

const router = Router();

router.use(requireRole('ADMINISTRADOR'));

router.post('/', validate({ body: crearUsuarioSchema }), crear);
router.get('/', validate({ query: listarUsuariosSchema }), listar);
router.get('/:id', validate({ params: idParamSchema }), obtener);

export default router;
