# Colección Postman

Exporta aquí la colección `next-support.postman_collection.json` con carpetas por requerimiento:

| Carpeta | Requests mínimos |
|---|---|
| RF01 Incidentes | `POST /api/incidentes`, `GET /api/incidentes?categoriaId=1`, `PATCH /api/incidentes/:id/estado` |
| RF02 Artículos | `POST /api/articulos`, `GET /api/articulos?soloElegibles=true`, `PATCH /api/articulos/:id/estado` |
| RF03 Indexación | `POST /api/articulos/reindexar` |
| RF04/RF05 Asistente | `POST /api/asistente/consultar` (éxito, `SIN_RESULTADOS`, descripción vacía, n8n caído) |
| RF06/RF07 Analítica | `GET /api/analitica/dashboard` y cada KPI individual |
| RF08 Historial | `GET /api/incidentes/:id/asistencias`, `POST /api/respuestas/:id/calificaciones` |

Cada request debe incluir un ejemplo de respuesta exitosa y otro de error (`{ error: { code, message } }`). La variable `baseUrl` debe apuntar a `http://localhost:3000/api`.

La colección implementada está en
[`next-support.postman_collection.json`](next-support.postman_collection.json) e
incluye las carpetas RF01–RF08, catálogos e integración interna. Variables:
`baseUrl`, `incidenteId`, `articuloId`, `respuestaId` e `internalToken`.
