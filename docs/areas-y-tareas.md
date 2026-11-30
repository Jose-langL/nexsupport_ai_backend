# Áreas y tareas del backend Node.js

Este documento es la fuente de verdad para repartir el trabajo del backend. Cada tarea tiene un ID, un archivo o evidencia concreta, un criterio de aceptación verificable, una dependencia y una estimación. No hay tareas genéricas del tipo "hacer el backend": cada fila se puede abrir, ejecutar y revisar.

> **Cómo usar este documento**
> 1. Elige tu perfil en la sección 4.
> 2. Toma solo tareas cuyas dependencias estén cerradas.
> 3. Abre una rama `feature/<area>-<tema>` y un PR pequeño.
> 4. Adjunta la evidencia indicada en la columna "Archivos / evidencia".
> 5. Marca la tarea como `Hecho` solo si cumple la Definition of Done de la sección 6.

---

## 1. Mapa de áreas técnicas

| Código | Área | Qué resuelve | Perfil dueño | Tareas | Horas |
|---|---|---|---|---|---|
| **BE-INF** | Infraestructura y configuración | Que el proyecto arranque igual en cualquier máquina y falle rápido si falta configuración. | Persona 1 / Persona 3 | 6 | 16 h |
| **BE-DB** | Datos y persistencia | Modelo relacional, migraciones, restricciones, datos sintéticos y cliente Prisma. | Persona 2 | 6 | 22 h |
| **BE-API** | API Core | Incidentes, artículos, validaciones, errores y documentación HTTP. | Persona 1 / Persona 4 | 10 | 31 h |
| **BE-RAG** | Asistente IA | Puente con n8n, estados de `ConsultaIA`, validación de fuentes, historial y calificación. | Persona 3 | 8 | 26 h |
| **BE-ANA** | Analítica | KPI calculados con SQL reproducible y endpoints del dashboard. | Persona 2 | 6 | 20 h |
| **BE-QA** | Calidad | Pruebas unitarias/integración, Postman y evidencias de las pruebas funcionales. | Persona 4 / Persona 2 / Persona 3 | 7 | 20 h |
| **BE-DOC** | Documentación y Git | README, contratos, reglas, ADRs, `AI_USAGE.md` y sincronización con el plan global. | Persona 4 | 5 | 14 h |
| | **Total** | | | **48** | **149 h** |

> Las horas son estimaciones de una sola persona. El equipo puede paralelizar; las tareas marcadas **Must** suman ~120 h y son el mínimo entregable.

### Áreas funcionales del dominio

| Área funcional | Requerimientos | Servicio principal | Tablas |
|---|---|---|---|
| Incidentes | RF01 | `incidentes.service.js` | `incidentes`, `categorias`, `usuarios` |
| Conocimiento | RF02, RF03 | `articulos.service.js` | `articulos_conocimiento` |
| Asistente RAG | RF04, RF05 | `asistente.service.js` | `consultas_ia`, `respuestas_ia`, `fuentes_respuesta` |
| Historial y evaluación | RF08 | `asistente.service.js` | `consultas_ia`, `respuestas_ia`, `calificaciones` |
| Analítica | RF06, RF07 | `analitica.service.js` | todas (consultas de solo lectura) |
| Transversal: seguridad y trazabilidad | Reglas arquitectónicas | `config/env.js`, `middlewares/` | — |

---

## 2. BE-INF — Infraestructura y configuración

| ID | Tarea específica | Archivos / evidencia | Criterio de aceptación | Prioridad | Horas | Sprint |
|---|---|---|---|---|---|---|
| **BE-INF-01** | Crear `package.json` con `"type": "module"`, `engines.node >= 20`, scripts `dev`, `start`, `test`, `lint`, `db:generate`, `db:migrate`, `db:seed` y las dependencias exactas del stack. | `package.json` | `npm install` termina sin errores y `npm run dev` inicia el servidor. | Must | 2 | 1 |
| **BE-INF-02** | Implementar `src/config/env.js` con un esquema Zod para `NODE_ENV`, `PORT`, `LOG_LEVEL`, `CORS_ORIGIN`, `DATABASE_URL`, las dos URLs de n8n, `N8N_TIMEOUT_MS`, `RAG_SIMILARITY_THRESHOLD` y `RAG_TOP_K`; exportar `env` y `corsOrigins`. | `src/config/env.js`, `.env.example`, `.gitignore` | Si falta `DATABASE_URL` el proceso termina con mensaje claro; `.env` no está versionado. | Must | 3 | 1 |
| **BE-INF-03** | Componer `src/app.js` en este orden: `helmet` → `cors` restringido → `express.json({ limit: '1mb' })` → `morgan` → Swagger → routers → `notFound` → `errorHandler`. | `src/app.js` | Una petición a una ruta inexistente devuelve `404` con `{ error: { code: "RUTA_NO_ENCONTRADA" } }`. | Must | 3 | 1 |
| **BE-INF-04** | Implementar `src/server.js` con escucha en `env.PORT`, cierre ordenado ante `SIGINT`/`SIGTERM`, `server.close()` y `prisma.$disconnect()`. | `src/server.js` | `Ctrl+C` cierra sin dejar el proceso colgado ni conexiones abiertas. | Must | 2 | 1 |
| **BE-INF-05** | Crear `Dockerfile` (Node 20 alpine, `prisma generate`, `migrate deploy` al arrancar) y `docker-compose.yml` con PostgreSQL 16, `healthcheck` y `depends_on: condition: service_healthy`. | `Dockerfile`, `docker-compose.yml` | `docker compose up --build` deja `db` saludable y `backend` respondiendo `/api/health`. | Must | 4 | 1 |
| **BE-INF-06** | Implementar `GET /api/health` con `SELECT 1` a PostgreSQL, `uptime` y timestamp; devolver `503` con código `DB_NO_DISPONIBLE` si la BD no responde. | `controllers/health.controller.js`, `routes/health.routes.js` | `curl /api/health` devuelve `200` con `database: "ok"`; al apagar la BD devuelve `503`. | Should | 2 | 1 |

---

## 3. BE-DB — Datos y persistencia

| ID | Tarea específica | Archivos / evidencia | Criterio de aceptación | Prioridad | Horas | Sprint |
|---|---|---|---|---|---|---|
| **BE-DB-01** | Modelar en `prisma/schema.prisma` las 8 tablas (`usuarios`, `categorias`, `incidentes`, `articulos_conocimiento`, `consultas_ia`, `respuestas_ia`, `fuentes_respuesta`, `calificaciones`) con enums `Prioridad`, `EstadoIncidente`, `EstadoConsultaIA`, `@map` a `snake_case` y `onDelete: Restrict`. | `prisma/schema.prisma` | `npx prisma validate` pasa; el diagrama ER coincide con las 8 tablas. | Must | 4 | 1 |
| **BE-DB-02** | Escribir la migración SQL inicial con los 3 tipos enum, las 8 tablas, `SERIAL`, `TIMESTAMP(3)`, `DECIMAL(5,4)` y `SMALLINT` donde corresponde. | `prisma/migrations/20260101000000_init/migration.sql` | `npx prisma migrate deploy` crea la base desde cero sin errores. | Must | 4 | 1 |
| **BE-DB-03** | Añadir claves foráneas `ON DELETE RESTRICT`, únicos (`correo`, `nombre` de categoría, `consulta_id`) e índices: `incidentes(fecha_creacion, categoria_id, prioridad, estado)`, `incidentes(estado, fecha_resolucion)`, `articulos(activo, verificado)`, `consultas(incidente_id, fecha)`, `fuentes(respuesta_id, articulo_id)`. | Migración SQL | `\di` en `psql` muestra los índices; los `JOIN` del dashboard los usan. | Must | 4 | 1 |
| **BE-DB-04** | Añadir `CHECK` de negocio: `fecha_resolucion >= fecha_creacion`, `similitud BETWEEN 0 AND 1`, `puntuacion BETWEEN 1 AND 5`; probar con `INSERT` inválidos que la BD los rechaza. | Migración SQL + captura de error | Los 3 `INSERT` inválidos fallan con violación de constraint. | Must | 3 | 1 |
| **BE-DB-05** | Construir `prisma/seed.js` con 5 categorías, 8 usuarios, 40 incidentes en 8 semanas, 14 artículos (12 elegibles + 1 inactivo + 1 no verificado), 5 consultas, 3 respuestas, 2 calificaciones y fechas coherentes. | `prisma/seed.js`, salida de `npm run db:seed` | `SELECT COUNT(*)` devuelve los conteos esperados; hay incidentes en al menos 6 semanas distintas. | Must | 5 | 1 |
| **BE-DB-06** | Documentar y ejecutar consultas de integridad (`huérfanos`, fechas invertidas, artículos elegibles) y `EXPLAIN ANALYZE` de los 3 KPI principales; guardar la salida como evidencia. | `docs/evidencias/sql-integridad.md` | Las 3 consultas devuelven 0 filas inválidas y los planes muestran uso de índices. | Should | 2 | 1 |

---

## 4. BE-API — API Core

| ID | Tarea específica | Archivos / evidencia | Criterio de aceptación | Prioridad | Horas | Sprint |
|---|---|---|---|---|---|---|
| **BE-API-01** | Crear `common.schema.js` con `idParamSchema` (entero positivo) y paginación `page >= 1`, `limit` entre 1 y 100, defaults 1 y 20. | `src/schemas/common.schema.js` | `GET /api/incidentes?page=0` devuelve `400 VALIDACION_FALLIDA`. | Must | 2 | 1 |
| **BE-API-02** | Implementar `incidente.schema.js`: alta con `titulo` 5–200, `descripcion` 10–5000, `categoriaId`, `prioridad`, `usuarioId`; filtros por fecha/categoría/prioridad/estado; `refine` que impide `fechaInicio > fechaFin`. | `src/schemas/incidente.schema.js` | Un rango invertido devuelve `400`; los textos se guardan con `trim()`. | Must | 3 | 1 |
| **BE-API-03** | Implementar `crearIncidente`: validar que categoría y usuario existan, crear con estado `ABIERTO` y devolver DTO con `categoria` y `usuario` anidados. | `services/incidentes.service.js` | `POST` con `categoriaId` inexistente devuelve `400 CATEGORIA_INEXISTENTE`; el alta válida devuelve `201`. | Must | 3 | 1 |
| **BE-API-04** | Implementar `listarIncidentes`: `where` dinámico, `count` + `findMany` en `$transaction`, orden por `fechaCreacion desc` y metadata `{ page, limit, total, totalPaginas }`. | `services/incidentes.service.js` | El total y los ítems coinciden con un `SELECT` directo (Prueba #4). | Must | 4 | 1 |
| **BE-API-05** | Implementar `obtenerIncidente` (incluye categoría, usuario, consultas, respuesta, fuentes y calificaciones) y `actualizarEstadoIncidente` (asigna `fechaResolucion` al pasar a `RESUELTO`/`CERRADO`, la limpia al reabrir). | `services/incidentes.service.js` | `PATCH` a `RESUELTO` llena `fechaResolucion`; volver a `EN_PROGRESO` la deja en `NULL`. | Must | 4 | 1 |
| **BE-API-06** | Implementar `articulo.schema.js`: alta/edición de los 5 campos de contenido, `activo`/`verificado`, `cambiarEstado` con al menos un campo y filtros `soloElegibles`/`busqueda`. | `src/schemas/articulo.schema.js` | Un `PATCH /estado` vacío devuelve `400`; `soloElegibles=true` se transforma a booleano. | Must | 3 | 2 |
| **BE-API-07** | Implementar `crearArticulo` y `actualizarArticulo` calculando `contenidoHash = SHA-256(titulo|problema|sintomas|causa|solucion)`; al editar se recalcula. | `services/articulos.service.js`, `utils/hash.js` | Dos artículos con el mismo contenido producen el mismo hash; editar un campo cambia el hash. | Must | 3 | 2 |
| **BE-API-08** | Implementar `cambiarEstadoArticulo`: persistir `activo`/`verificado`, y si deja de ser elegible llamar (best-effort) al Flujo 1 de n8n; devolver `reindexacion: solicitada/fallida/no_requerida`. | `services/articulos.service.js` | Desactivar un artículo lo excluye de `soloElegibles`; si n8n está caído el cambio igual persiste (Prueba #6). | Must | 3 | 2 |
| **BE-API-09** | Implementar `listarArticulos` con búsqueda `contains` insensible en título/problema/síntomas, paginación y filtro de elegibles. | `services/articulos.service.js` | `GET /api/articulos?soloElegibles=true` devuelve solo `activo && verificado`. | Must | 2 | 2 |
| **BE-API-10** | Cablear routers/controllers de incidentes y artículos, `asyncHandler`, `validate` en body/query/params y ordenar `/reindexar` antes de `/:id`; documentar todo en OpenAPI y Swagger UI. | `src/routes/`, `src/controllers/`, `src/docs/openapi.js` | `/api/docs` lista todos los endpoints; ningún controlador contiene reglas de negocio. | Must | 4 | 2 |

---

## 5. BE-RAG — Asistente IA

| ID | Tarea específica | Archivos / evidencia | Criterio de aceptación | Prioridad | Horas | Sprint |
|---|---|---|---|---|---|---|
| **BE-RAG-01** | Implementar `n8n.client.js` con `fetch`, `Content-Type: application/json`, `AbortController` y timeout configurable; traducir timeout a `504 N8N_TIMEOUT` y fallo de red a `N8N_INACCESIBLE` interno, que el servicio convierte en `502 ASISTENTE_NO_DISPONIBLE` o `502 REINDEXACION_FALLIDA`. | `src/clients/n8n.client.js`, `services/asistente.service.js`, `services/articulos.service.js` | Con n8n apagado, el endpoint responde `502` controlado y no tumba el proceso. | Must | 3 | 2 |
| **BE-RAG-02** | Implementar `consultarAsistenteSchema`: `incidenteId` entero positivo y `descripcion` con `trim()`, mínimo 1 y máximo 2000. | `src/schemas/asistente.schema.js` | `""` y `"   "` devuelven `400 DESCRIPCION_VACIA` antes de crear `ConsultaIA` (Prueba #7). | Must | 2 | 2 |
| **BE-RAG-03** | En `consultarAsistente`, validar de nuevo el texto, verificar que el incidente exista (`404`) y crear `ConsultaIA` con estado `PENDIENTE` antes de llamar a n8n. | `services/asistente.service.js` | Cada intento válido deja una fila `PENDIENTE` que luego cambia de estado. | Must | 3 | 2 |
| **BE-RAG-04** | Invocar el Flujo 2 con `{ consultaId, incidenteId, descripcion, topK, umbral }`; si n8n devuelve `estado: "ERROR"` o una respuesta vacía, marcar `ConsultaIA = ERROR` y responder `502`. | `services/asistente.service.js` | Un payload de error de n8n deja la consulta en `ERROR` (Prueba #8). | Must | 3 | 2 |
| **BE-RAG-05** | Implementar `filtrarFuentesValidas`: deduplicar por `articuloId`, descartar `similitud < umbral`, consultar PostgreSQL con `activo = true AND verificado = true`, ordenar desc y recortar a `RAG_TOP_K`. | `services/asistente.service.js` | Un artículo desactivado nunca aparece en la respuesta (Prueba #6); el máximo de fuentes es `topK`. | Must | 4 | 2 |
| **BE-RAG-06** | Implementar la máquina de estados: `PENDIENTE → RESPONDIDA` (con fuentes), `PENDIENTE → SIN_RESULTADOS` (sin fuentes, sin inventar) y `PENDIENTE → ERROR` (fallo externo); persistir `RespuestaIA` y `FuenteRespuesta` solo en `RESPONDIDA`. | `services/asistente.service.js` | Los tres caminos dejan el estado correcto y `SIN_RESULTADOS` no crea respuesta. | Must | 4 | 2 |
| **BE-RAG-07** | Implementar `GET /api/incidentes/:id/asistencias` (cronológico, con pregunta, estado, respuesta, fuentes y calificaciones) y `POST /api/respuestas/:id/calificaciones` (1–5 + comentario opcional). | `services/asistente.service.js`, `routes/` | El historial devuelve las consultas en orden; una nota `6` devuelve `400` (Pruebas #9 y #10). | Must | 4 | 2 |
| **BE-RAG-08** | Escribir pruebas de los 4 caminos RAG (vacío, sin fuentes, error, éxito) con Prisma y n8n mockeados, y capturar evidencias de las pruebas #6, #7, #8 y #10. | `tests/unit/asistente.service.test.js`, `docs/evidencias/` | `npm test` cubre los 4 caminos; las evidencias muestran filas y respuestas HTTP. | Must | 3 | 2 |

---

## 6. BE-ANA — Analítica

| ID | Tarea específica | Archivos / evidencia | Criterio de aceptación | Prioridad | Horas | Sprint |
|---|---|---|---|---|---|---|
| **BE-ANA-01** | Construir `whereIncidentes` y `whereConsultas` con `Prisma.sql`/`Prisma.join` (nunca concatenación de strings) para fechas, categoría y prioridad. | `services/analitica.service.js` | Un filtro con `prioridad=CRITICA` no rompe la consulta y no permite inyección SQL. | Must | 3 | 3 |
| **BE-ANA-02** | Implementar KPI-01/02/03 en una consulta: total, distribución por estado, `%` de resolución y promedio de horas con `FILTER`, `AVG` y `ROUND`. | `services/analitica.service.js` | Los valores coinciden con `SELECT` directos en `psql`. | Must | 4 | 3 |
| **BE-ANA-03** | Implementar KPI-04 (tendencia semanal con `DATE_TRUNC('week', ...)`) y KPI-05 (ranking de categorías con porcentaje). | `services/analitica.service.js` | La serie semanal coincide punto a punto con SQL (Prueba #5). | Must | 4 | 3 |
| **BE-ANA-04** | Implementar KPI-06 (efectividad RAG por estado de `ConsultaIA`) y KPI-07 (promedio e histograma de calificaciones 1–5). | `services/analitica.service.js` | El promedio y el histograma coinciden con `SELECT` sobre `calificaciones`. | Must | 3 | 3 |
| **BE-ANA-05** | Exponer `/api/analitica/resumen`, `/tendencia-semanal`, `/por-categoria`, `/rag`, `/calificaciones` y `/dashboard` con filtros Zod comunes. | `routes/analitica.routes.js`, `controllers/analitica.controller.js` | Los 6 endpoints responden `200` y `/dashboard` agrupa todo. | Must | 3 | 3 |
| **BE-ANA-06** | Documentar el contraste SQL de cada KPI (consulta exacta, resultado y captura del endpoint) y redactar al menos 3 conclusiones numéricas para el informe. | `docs/evidencias/analitica.md` | Cada cifra del dashboard tiene su `SELECT` reproducible y una conclusión asociada. | Must | 3 | 3 |

---

## 7. BE-QA — Calidad

| ID | Tarea específica | Archivos / evidencia | Criterio de aceptación | Prioridad | Horas | Sprint |
|---|---|---|---|---|---|---|
| **BE-QA-01** | Configurar Vitest con `environment: node`, `setupFiles: tests/setup.js` y scripts `test`/`test:watch`; ESLint con flat config. | `vitest.config.js`, `tests/setup.js`, `eslint.config.js` | `npm test` y `npm run lint` ejecutan sin configuración manual. | Must | 2 | 1 |
| **BE-QA-02** | Escribir pruebas de esquemas: descripción vacía, puntuación fuera de 1–5, rango de fechas invertido y paginación por defecto. | `tests/unit/schemas.test.js` | Los 4 casos fallan/pasan como se espera. | Must | 2 | 1 |
| **BE-QA-03** | Escribir pruebas de servicio con mocks de Prisma/n8n: descripción vacía no llama a n8n, sin fuentes → `SIN_RESULTADOS`, fallo de n8n → `ERROR`, éxito → `RESPONDIDA` y fuentes persistidas. | `tests/unit/asistente.service.test.js` | Los 4 caminos quedan cubiertos. | Must | 4 | 2 |
| **BE-QA-04** | Escribir una prueba de integración con Supertest y base de pruebas: crear incidente, listar con filtro y cambiar estado. | `tests/integration/incidentes.test.js` | La prueba corre contra PostgreSQL de test y limpia sus datos. | Should | 3 | 3 |
| **BE-QA-05** | Armar la colección Postman con carpetas RF01, RF02, RF04/RF05, RF06/RF07 y RF08; incluir ejemplos de éxito y error. | `docs/postman/next-support.postman_collection.json` | La colección se importa y ejecuta contra `localhost:3000`. | Must | 3 | 2 |
| **BE-QA-06** | Capturar evidencias de las pruebas #6, #7, #8 y #10: artículo desactivado excluido, descripción vacía sin ejecución en n8n, n8n caído → `ERROR`, calificación persistida y KPI actualizado. | `docs/evidencias/pruebas-backend.md` | Cada prueba tiene request, response, fila en BD y captura. | Must | 3 | 3 |
| **BE-QA-07** | Configurar un script de CI local (`npm run lint && npm test`) y documentar cómo ejecutarlo antes de cada PR. | `package.json`, `docs/evidencias/ci.md` | El script falla si hay lint o tests rojos. | Could | 3 | 3 |

---

## 8. BE-DOC — Documentación y Git

| ID | Tarea específica | Archivos / evidencia | Criterio de aceptación | Prioridad | Horas | Sprint |
|---|---|---|---|---|---|---|
| **BE-DOC-01** | Mantener `README.md` con stack, estructura, arranque local/Docker, variables y tabla de endpoints. | `README.md` | Un integrante nuevo puede levantar la API siguiendo solo el README. | Must | 3 | 1 |
| **BE-DOC-02** | Mantener `docs/api-contract.md` y `docs/reglas-negocio.md` sincronizados con los esquemas Zod y las rutas reales. | `docs/` | No hay endpoint sin contrato ni regla sin código que la aplique. | Must | 3 | 2 |
| **BE-DOC-03** | Documentar la arquitectura y las decisiones (Node/Express/Prisma/Zod/fetch) en `docs/arquitectura.md` con ADRs. | `docs/arquitectura.md` | Cada decisión tiene contexto, alternativa descartada y consecuencia. | Must | 3 | 2 |
| **BE-DOC-04** | Registrar en `AI_USAGE.md` las herramientas usadas, qué sugirió la IA y qué revisó/corrigió el equipo por sprint. | `/AI_USAGE.md` | Hay una entrada por sprint y por integrante. | Must | 2 | 1-3 |
| **BE-DOC-05** | (Obsoleto) Sincronizar los documentos globales que vivían en `doc/`. | — | La carpeta `doc/` fue eliminada por decisión del equipo el 29/11/2026; la documentación vigente está en `docs/`. | — | 3 | 3 |

---

## 9. Asignación por persona

> Si el equipo tiene 3 personas, reparte las tareas de la Persona 4 entre las otras tres. Si tiene 2, prioriza las tareas **Must** y elimina las **Could**.

### Persona 1 — Backend Core & API (`[Definir encargado]`)

| Tarea | Área | Horas | Sprint |
|---|---|---|---|
| BE-INF-01, BE-INF-02, BE-INF-03, BE-INF-04 | Infraestructura | 10 | 1 |
| BE-API-01, BE-API-02, BE-API-03, BE-API-04, BE-API-05 | Incidentes | 16 | 1 |
| BE-API-06, BE-API-07, BE-API-08, BE-API-09 | Artículos | 11 | 2 |
| **Total** | | **37 h** | |

**Responsabilidad de cierre:** que el CRUD de incidentes y artículos funcione, valide y devuelva DTOs; que ningún controlador tenga lógica de negocio.

### Persona 2 — Datos & Analítica SQL (`[Definir encargado]`)

| Tarea | Área | Horas | Sprint |
|---|---|---|---|
| BE-DB-01, BE-DB-02, BE-DB-03, BE-DB-04 | Modelo y migraciones | 15 | 1 |
| BE-DB-05, BE-DB-06 | Seed e integridad | 7 | 1 |
| BE-ANA-01, BE-ANA-02, BE-ANA-03, BE-ANA-04 | KPI SQL | 14 | 3 |
| BE-ANA-05, BE-ANA-06 | Endpoints y contraste | 6 | 3 |
| BE-QA-04 | Integración | 3 | 3 |
| **Total** | | **45 h** | |

**Responsabilidad de cierre:** que cada cifra del dashboard se pueda reproducir con un `SELECT` y que el seed tenga datos suficientes en 8 semanas.

### Persona 3 — IA/RAG & Contenedores (`[Definir encargado]`)

| Tarea | Área | Horas | Sprint |
|---|---|---|---|
| BE-INF-05, BE-INF-06 | Docker y health | 6 | 1 |
| BE-RAG-01, BE-RAG-02, BE-RAG-03, BE-RAG-04 | Puente n8n | 11 | 2 |
| BE-RAG-05, BE-RAG-06, BE-RAG-07 | Fuentes, estados e historial | 12 | 2 |
| BE-RAG-08 | Pruebas y evidencias RAG | 3 | 2 |
| BE-QA-05, BE-QA-06 | Postman y evidencias | 6 | 2-3 |
| **Total** | | **38 h** | |

**Responsabilidad de cierre:** que el asistente nunca invente una respuesta sin fuentes y que un artículo desactivado no aparezca jamás.

### Persona 4 — QA, Contrato y Documentación (`[Definir encargado]`)

| Tarea | Área | Horas | Sprint |
|---|---|---|---|
| BE-API-10 | Routers, OpenAPI y Swagger | 4 | 2 |
| BE-QA-01, BE-QA-02, BE-QA-03 | Base de pruebas | 8 | 1-2 |
| BE-QA-07 | CI local | 3 | 3 |
| BE-DOC-01, BE-DOC-02, BE-DOC-03, BE-DOC-04, BE-DOC-05 | Documentación | 14 | 1-3 |
| **Total** | | **29 h** | |

**Responsabilidad de cierre:** que cualquier persona pueda entender y probar el backend sin preguntar; que Swagger y Postman estén al día.

---

## 10. Orden de ejecución y dependencias

```text
Sprint 1
  BE-INF-01 → BE-INF-02 → BE-INF-03 → BE-INF-04
  BE-DB-01 → BE-DB-02 → BE-DB-03 → BE-DB-04 → BE-DB-05 → BE-DB-06
  BE-API-01 → BE-API-02 → BE-API-03 → BE-API-04 → BE-API-05
  BE-QA-01 → BE-QA-02
  BE-DOC-01

Sprint 2
  BE-API-06 → BE-API-07 → BE-API-08 → BE-API-09
  BE-API-10 (necesita API-01..09)
  BE-RAG-01 → BE-RAG-02 → BE-RAG-03 → BE-RAG-04
  BE-RAG-05 → BE-RAG-06 → BE-RAG-07 → BE-RAG-08
  BE-QA-03, BE-QA-05
  BE-DOC-02, BE-DOC-03

Sprint 3
  BE-ANA-01 → BE-ANA-02 → BE-ANA-03 → BE-ANA-04 → BE-ANA-05 → BE-ANA-06
  BE-QA-04, BE-QA-06, BE-QA-07
  BE-DOC-04, BE-DOC-05
```

**Regla:** una tarea no empieza si su dependencia no está en `develop` con PR aprobado. Las tareas de analítica dependen de que el seed (BE-DB-05) tenga datos de varias semanas.

---

## 11. Definition of Done de una tarea

Una tarea del backend solo se marca `Hecho` si cumple **todo** esto:

- [ ] El código está en una rama `feature/*` o `fix/*` y se integró con PR.
- [ ] El criterio de aceptación de la fila se ejecutó y se adjuntó evidencia.
- [ ] `npm run lint` y `npm test` pasan.
- [ ] No se agregaron secretos, `console.log` de debug ni `node_modules`.
- [ ] La documentación afectada (`README`, `api-contract`, `reglas-negocio`) se actualizó.
- [ ] Si cambió un contrato HTTP, se actualizó `src/docs/openapi.js` y la colección Postman.
- [ ] Si tocó BD, la migración se puede ejecutar desde cero y el seed sigue funcionando.
- [ ] El PR describe qué prueba funcional cubre y qué evidencia adjunta.

---

## 12. Trazabilidad tarea → requerimiento → prueba

| Requerimiento | Tareas del backend | Prueba funcional |
|---|---|---|
| RF01 Gestión de incidentes | BE-API-01..05, BE-API-10 | #4 |
| RF02 Base de conocimiento | BE-API-06..09, BE-API-10 | #6 |
| RF03 Indexación vectorial | BE-API-08, BE-DB-05, BE-RAG-01 | Idempotencia de seed/Flujo 1 |
| RF04 Búsqueda semántica | BE-RAG-01..05 | #1, #2, #3 |
| RF05 Asistente RAG fundamentado | BE-RAG-02..06 | #1, #2, #3, #6, #7 |
| RF06 Análisis SQL | BE-ANA-01..05, BE-DB-06 | #5 |
| RF07 Dashboard con datos reales | BE-ANA-05, BE-ANA-06 | #5 |
| RF08 Historial y calificación | BE-RAG-07 | #9, #10 |
| Fallo de embeddings/IA | BE-RAG-01, BE-RAG-04, BE-RAG-06 | #8 |
| Aislamiento del frontend | BE-INF-03, BE-DOC-02 | Inspección DevTools |

---

## 13. Checklist de cierre del backend

- [ ] Las 48 tareas están en el tablero con su ID y responsable.
- [ ] Las tareas **Must** están en `develop` y con evidencia.
- [ ] `npm install && npm run db:migrate && npm run db:seed && npm run dev` funciona desde cero.
- [ ] `npm test` y `npm run lint` en verde.
- [ ] `/api/docs` documenta todos los endpoints.
- [ ] Las pruebas #4, #6, #7, #8, #9 y #10 tienen evidencia del backend.
- [ ] No queda ninguna referencia a Spring Boot, JPA o Java en la documentación.
- [ ] `AI_USAGE.md` actualizado y sin secretos.
