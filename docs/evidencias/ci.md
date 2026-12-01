# Evidencia de integración continua (BE-QA-07)

Comando ejecutado antes del cierre:

```bash
npm run lint && npm test
```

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

 RUN  v2.1.9 /home/velas/Documentos/repos_locales/nexsupport_ai_backend

 ✓ tests/unit/asistente.service.test.js (5 tests) 19ms
 ✓ tests/unit/schemas.test.js (19 tests) 47ms
 ✓ tests/unit/app.test.js (3 tests) 51ms

 Test Files  3 passed (3)
      Tests  27 passed (27)
   Start at  11:48:49
   Duration  1.23s
```

## Cobertura de las pruebas

| Archivo | Qué verifica |
|---|---|
| `tests/unit/schemas.test.js` | `express-validator`: enums, rangos de fechas, paginación 1–100, PATCH vacío, campos desconocidos, calificación entera 1–5. |
| `tests/unit/asistente.service.test.js` | `DESCRIPCION_VACIA` sin llamar a n8n, `SIN_RESULTADOS` sin insertar respuesta, `ERROR` + 502 si n8n falla, persistencia de respuesta/fuentes, deduplicación por artículo, umbral y `topK`. |
| `tests/unit/app.test.js` | `404 RUTA_NO_ENCONTRADA` con el sobre de error estable, `/api/openapi.json` válido y cabeceras de seguridad. |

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
