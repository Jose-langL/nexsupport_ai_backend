# Evidencia de verificación local (BE-QA-07)

Verificación de la rama de arreglos ejecutada el 1/12/2026 con `npm run lint`, `npm test` y `npm audit`.

## ESLint

```text
> next-support-backend@1.0.0 lint
> eslint .
```

Sin errores ni advertencias.

## Vitest

```text
> next-support-backend@1.0.0 test
> vitest run

 RUN  v5.1.2 /home/velas/Documentos/repos_locales/nexsupport_ai_backend

 Test Files  5 passed (5)
      Tests  40 passed (40)
   Start at  21:27:10
   Duration  1.08s
```

## Cobertura de las pruebas

| Archivo | Qué verifica |
|---|---|
| `tests/unit/schemas.test.js` | `express-validator`: enums, rangos de fechas, paginación 1–100, PATCH vacío, campos desconocidos, calificación entera 1–5 y límite bcrypt de 72 bytes UTF-8. |
| `tests/unit/asistente.service.test.js` | `DESCRIPCION_VACIA` sin llamar a n8n, `SIN_RESULTADOS` sin insertar respuesta, `ERROR` + 502 si n8n falla, persistencia de respuesta/fuentes, deduplicación por artículo, umbral y `topK`. |
| `tests/unit/app.test.js` | `404 RUTA_NO_ENCONTRADA`, OpenAPI con autenticación Bearer y cabeceras de seguridad. |
| `tests/unit/auth.test.js` | Hash bcrypt, validación de login, JWT y resolución de identidad por rol. |
| `tests/unit/n8n.client.test.js` | El cliente envía el secreto compartido en la cabecera del webhook. |

Las pruebas no necesitan PostgreSQL ni n8n: `src/config/db.js` y
`src/clients/n8n.client.js` se mockean en `tests/unit/asistente.service.test.js`, y
`tests/setup.js` define las variables de entorno obligatorias antes de importar los
módulos.

## Verificación manual complementaria

```bash
npm run db:migrate
npm run db:seed
npm start
curl http://localhost:3000/api/health
curl http://localhost:3000/api/analitica/resumen
```

Resultados en `pruebas-backend.md`, `sql-integridad.md` y `analitica.md`.
