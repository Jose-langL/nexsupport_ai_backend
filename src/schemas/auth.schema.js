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

export const registerSchema = [
  body('nombre')
    .isString()
    .withMessage('El nombre es obligatorio.')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('El nombre debe tener entre 2 y 120 caracteres.'),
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
    .isLength({ min: 8, max: 128 })
    .withMessage('La contrasena debe tener entre 8 y 128 caracteres.')
    .bail()
    .custom((valor) => Buffer.byteLength(valor, 'utf8') <= 72)
    .withMessage('La contrasena no puede superar 72 bytes UTF-8.'),
  body('areaId')
    .isInt({ min: 1 })
    .withMessage('Selecciona un area valida.')
    .toInt(),
];
