import { body } from 'express-validator';

export const loginSchema = [
  body('correo')
    .isString()
    .withMessage('El correo es obligatorio.')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('El correo no es valido.')
    .isLength({ max: 160 })
    .withMessage('El correo no puede superar 160 caracteres.'),
  body('password')
    .isString()
    .withMessage('La contrasena es obligatoria.')
    .isLength({ min: 1, max: 128 })
    .withMessage('La contrasena debe tener entre 1 y 128 caracteres.')
    .bail()
    .custom((valor) => Buffer.byteLength(valor, 'utf8') <= 72)
    .withMessage('La contrasena no puede superar 72 bytes UTF-8.'),
];
