# Evidencias del backend

Esta carpeta concentra las pruebas que exigen captura y contraste con la base de datos. Cada archivo debe incluir: comando o request, respuesta HTTP, consulta SQL de verificación y captura (si aplica).

| Archivo esperado | Prueba | Contenido mínimo |
|---|---|---|
| `sql-integridad.md` | BE-DB-06 | Conteo de huérfanos, fechas invertidas, artículos elegibles y `EXPLAIN ANALYZE` de los KPI. |
| `pruebas-backend.md` | #6, #7, #8, #10 | Artículo desactivado excluido, descripción vacía sin llamada a n8n, n8n caído → `ERROR`, calificación persistida. |
| `analitica.md` | #5 | `SELECT` exacto de cada KPI, resultado y comparación con `/api/analitica/*`. |
| `ci.md` | BE-QA-07 | Salida de `npm run lint && npm test` antes de un PR. |
| `reporte-pruebas.md` | Cierre | Documento consolidado de las 10 pruebas funcionales. |

> No se versionan capturas con datos personales reales ni claves de API. Usa el seed sintético.

## Archivos entregados

- [`sql-integridad.md`](sql-integridad.md)
- [`pruebas-backend.md`](pruebas-backend.md)
- [`analitica.md`](analitica.md)
- [`ci.md`](ci.md)
- [`reporte-pruebas.md`](reporte-pruebas.md)
