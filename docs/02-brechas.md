# 02 · Brechas entre el código y el enunciado

> **Tarea:** Fase B · Diagnóstico de lo existente
> **Rama:** `docs/requisitos`
> **Fecha:** 29/11/2026
> **Nota de vigencia:** este documento registra el diagnóstico histórico de esa fecha; varias brechas, incluida autenticación, pruebas y migraciones, ya fueron corregidas después. No usar sus estados como descripción del código actual.
> **Fuente de verdad:** [`00-enunciado.txt`](00-enunciado.txt) y [`01-requisitos.md`](01-requisitos.md).
> **Evidencia del estado auditado:** lectura del repositorio y `docs/`; ejecución de `npm test`, `npm run lint` y `npx prisma validate` el 29/11/2026. Las referencias a Prisma describen el código existente durante esa auditoría, no el stack objetivo.

> **Decisión documental posterior:** el backend objetivo usa PostgreSQL mediante el paquete npm `postgres` (Postgres.js), SQL parametrizado y esquema SQL. No se usará Prisma ni otro ORM. Las observaciones de brechas, incluyendo que la implementación requería migrar desde Prisma, describen exclusivamente el estado al momento de la auditoría; el modelo de base de datos vigente se documenta en `docs/base-de-datos/README.md` y `database/schema.sql`.
> **Alcance:** este documento solo diagnostica. No modifica código de aplicación ni convierte una interpretación del código en requisito aprobado.
> **Nota posterior:** la carpeta global `doc/` fue eliminada por decisión del equipo después de este diagnóstico. Las referencias a `doc/*.md` se conservan como evidencia histórica de lo que se leyó; esos archivos ya no existen.

---

## 1. Resumen ejecutivo

El backend actual no es un esqueleto: es una API Express funcional con 20 endpoints, 8 tablas, migración SQL, seed de 8 semanas y 19 pruebas. Cubre el CRUD de incidentes y artículos, el historial de asistencias, la calificación 1–5 y 7 KPI analíticos.

La brecha principal no está en el CRUD, sino en la cadena de IA. El backend **delega embeddings, búsqueda vectorial y generación en dos webhooks de n8n**; no contiene los flujos, ni clientes de Qdrant/Gemini, ni configuración de esos servicios. Por eso RF03, RF04 y RF05 no pueden declararse implementados desde este repositorio: son **no verificables** con la evidencia disponible.

La segunda brecha es de coherencia documental. En la auditoría, `01-requisitos.md` registraba como decisión del equipo Node.js **sin framework**, PostgreSQL con `pg` y validación propia; el código usaba **Express, Prisma y una librería de validación externa**. T1 fue aprobado para continuar, pero sus decisiones DE-01 a DE-03 seguían marcadas como pendientes de aval y contradecían la implementación en ese momento. La decisión posterior sobre el driver se registra arriba; la migración de código sigue pendiente.

### 1.1 Hallazgos principales

| ID | Hallazgo | Severidad | Evidencia |
|---|---|---|---|
| **F-01** | La decisión de stack de T1 (sin framework, `pg`, validación propia) contradice el código (Express, Prisma, librería de validación externa) y la documentación del backend. | Crítica | `01-requisitos.md` §8; `package.json`; `src/app.js`; `docs/arquitectura.md` ADR-01 a ADR-03 |
| **F-02** | La cadena RAG (Gemini, Qdrant, Flujo 1 y Flujo 2) no está en el repositorio; solo se invocan dos webhooks de n8n. | Crítica | `src/clients/n8n.client.js`; `src/services/asistente.service.js`; no hay workflows ni clientes Qdrant/Gemini |
| **F-03** | Faltan los catálogos de categorías y usuarios y el endpoint interno de artículos elegibles; además no existe el endpoint opcional de casos similares. | Alta | `src/routes/index.js`; `01-requisitos.md` RF01/RF03/RF04 |
| **F-04** | No existe estado de indexación (`indice_pendiente`, `fecha_indexado`) ni reintento; un fallo de n8n solo se registra en consola. | Alta | `src/services/articulos.service.js`; `prisma/schema.prisma` |
| **F-05** | No se validan transiciones de estado y no hay unicidad de calificación por respuesta. | Alta | `src/services/incidentes.service.js`; `prisma/schema.prisma` |
| **F-06** | `npm test` falla 1 de 19 pruebas y la cobertura se limita a esquemas y al servicio del asistente. | Alta | `tests/unit/asistente.service.test.js`; ejecución del 29/11/2026 |
| **F-07** | Los nombres de endpoint de T1 (`/api/chat`, `/calificacion`, `/efectividad-rag`) no coinciden con los implementados. | Media | `01-requisitos.md` §3; `src/routes/`; `docs/api-contract.md` |
| **F-08** | La documentación del backend sobreestima lo verificado: evidencias vacías y tareas marcadas como cubiertas que no lo están. | Media | `docs/evidencias/`; `docs/postman/`; `docs/areas-y-tareas.md` |

### 1.2 Semáforo por requisito funcional

| RF       | Estado desde el código    | Motivo corto                                                                                             |
| -------- | ------------------------- | -------------------------------------------------------------------------------------------------------- |
| **RF01** | Parcial                   | CRUD, filtros y cambio de estado existen; faltan catálogos y validación de transiciones.                 |
| **RF02** | Parcial                   | CRUD y elegibilidad existen; falta el endpoint interno que consume n8n y el estado de indexación.        |
| **RF03** | No verificable            | Solo existe el disparo `POST /api/articulos/reindexar`; el Flujo 1 y Qdrant están fuera del repositorio. |
| **RF04** | Parcial                   | El backend revalida fuentes y aplica umbral/topK, pero embedding y búsqueda los hace n8n.                |
| **RF05** | Parcial                   | El backend persiste y valida fuentes, pero no valida que el texto generado cite solo esas fuentes.       |
| **RF06** | Implementado con reservas | 7 KPI con SQL parametrizado; la lista oficial de indicadores de §6 sigue vacía.                          |
| **RF07** | Contrato backend listo    | `/api/analitica/dashboard` existe; el dashboard es frontend y queda fuera de este repositorio.           |
| **RF08** | Parcial                   | Historial y calificación existen; unicidad de calificación y autenticación siguen sin definir.           |

---

## 2. Qué existe

### 2.1 Stack realmente implementado

| Pieza | Implementación actual | Evidencia | Observación |
|---|---|---|---|
| Runtime | Node.js >= 20, ESM | `package.json` | Coincide con T1 en el runtime. |
| HTTP | Express 4 | `src/app.js`, `src/routes/` | Contradice DE-01 de T1 (sin framework). |
| Persistencia | Prisma 6 + PostgreSQL 16 | `prisma/schema.prisma`, `src/config/prisma.js` | Contradice DE-02 de T1 (`pg`). |
| Validación | `express-validator` 7 | `src/schemas/`, `src/middlewares/validate.js` | Contradice DE-03 de T1 (validación propia). |
| Cliente externo | `fetch` nativo con `AbortController` | `src/clients/n8n.client.js` | Único cliente externo del backend. |
| Pruebas | Vitest + Supertest | `tests/`, `vitest.config.js` | 19 pruebas; 1 falla. |
| Documentación API | OpenAPI 3 + Swagger UI | `src/docs/openapi.js` | 20 rutas documentadas. |
| Contenedores | Docker Compose con `db` y `backend` | `docker-compose.yml` | No incluye Qdrant ni n8n. |

### 2.2 Endpoints implementados

| # | Método | Ruta | RF | Estado |
|---|---|---|---|---|
| 1 | GET | `/api/health` | — | Verifica API y PostgreSQL. |
| 2 | POST | `/api/incidentes` | RF01 | Crea con estado `ABIERTO`. |
| 3 | GET | `/api/incidentes` | RF01 | Filtros y paginación. |
| 4 | GET | `/api/incidentes/:id` | RF01 | Detalle con consultas IA. |
| 5 | PATCH | `/api/incidentes/:id/estado` | RF01 | Cambia estado y fecha de resolución. |
| 6 | GET | `/api/incidentes/:id/asistencias` | RF08 | Historial de asistencias. |
| 7 | POST | `/api/articulos` | RF02 | Crea y calcula hash. |
| 8 | GET | `/api/articulos` | RF02 | Lista, `soloElegibles`, búsqueda. |
| 9 | GET | `/api/articulos/:id` | RF02 | Detalle. |
| 10 | PUT | `/api/articulos/:id` | RF02 | Actualiza y recalcula hash. |
| 11 | PATCH | `/api/articulos/:id/estado` | RF02 | Cambia `activo` y `verificado`. |
| 12 | POST | `/api/articulos/reindexar` | RF03 | Dispara el Flujo 1 de n8n. |
| 13 | POST | `/api/asistente/consultar` | RF04, RF05 | Consulta RAG. |
| 14 | POST | `/api/respuestas/:id/calificaciones` | RF08 | Califica 1–5. |
| 15 | GET | `/api/analitica/resumen` | RF06 | KPI-01/02/03. |
| 16 | GET | `/api/analitica/tendencia-semanal` | RF06 | KPI-04. |
| 17 | GET | `/api/analitica/por-categoria` | RF06 | KPI-05. |
| 18 | GET | `/api/analitica/rag` | RF06 | KPI-06. |
| 19 | GET | `/api/analitica/calificaciones` | RF06 | KPI-07. |
| 20 | GET | `/api/analitica/dashboard` | RF06, RF07 | Todos los KPI en una respuesta. |

Además se sirven `GET /api/openapi.json` y `/api/docs` (Swagger UI). No existen rutas de categorías, usuarios, endpoint interno ni casos similares.

### 2.3 Modelo de datos


#### Esquema observado en el diagnóstico

| Entidad | Campos principales | Restricciones observadas |
|---|---|---|
| `usuarios` | `id`, `nombre`, `correo`, `area` | `correo` único; FK `Restrict`. |
| `categorias` | `id`, `nombre`, `descripcion` | `nombre` único. |
| `incidentes` | `titulo`, `descripcion`, `categoria_id`, `prioridad`, `estado`, `fecha_creacion`, `fecha_resolucion`, `usuario_id` | `CHECK fecha_resolucion >= fecha_creacion`; índices por fecha/categoría/prioridad/estado. |
| `articulos_conocimiento` | `titulo`, `problema`, `sintomas`, `causa`, `solucion`, `activo`, `verificado`, `contenido_hash` | Índice `(activo, verificado)`; sin campos de indexación. |
| `consultas_ia` | `incidente_id`, `pregunta`, `fecha`, `estado` | Enum `EstadoConsultaIA`; índice `(incidente_id, fecha)`. |
| `respuestas_ia` | `consulta_id` único, `respuesta`, `fecha` | Una respuesta por consulta. |
| `fuentes_respuesta` | `respuesta_id`, `articulo_id`, `similitud` | Único `(respuesta_id, articulo_id)`; `CHECK 0 <= similitud <= 1`. |
| `calificaciones` | `respuesta_id`, `puntuacion`, `comentario`, `fecha` | `CHECK 1 <= puntuacion <= 5`; sin único por respuesta. |

#### Modelo definido en el árbol de trabajo

`docs/areas-y-tareas.md`, tareas BE-DB-01 a BE-DB-04, define ocho tablas: `usuarios`, `categorias`, `incidentes`, `articulos_conocimiento`, `consultas_ia`, `respuestas_ia`, `fuentes_respuesta` y `calificaciones`. El modelo debe mapear nombres a `snake_case`, usar `onDelete: Restrict` y declarar los enums `Prioridad`, `EstadoIncidente` y `EstadoConsultaIA`.

| Entidad | Relaciones y reglas del modelo planificado |
|---|---|
| `usuarios` | Referenciada por incidentes, artículos y consultas IA. Índice único por `correo`. |
| `categorias` | Referenciada por incidentes. Índice único por `nombre`. |
| `incidentes` | FK a usuario y categoría; índices por `fecha_creacion`, `categoria_id`, `prioridad`, `estado` y compuesto `(estado, fecha_resolucion)`; CHECK `fecha_resolucion >= fecha_creacion`. |
| `articulos_conocimiento` | Índice compuesto `(activo, verificado)`; sirve como entidad de conocimiento y fuente. |
| `consultas_ia` | FK a incidente y usuario; índice compuesto `(incidente_id, fecha)`; estado mediante `EstadoConsultaIA`. |
| `respuestas_ia` | FK a consulta; índice único por `consulta_id` (a lo sumo una respuesta por consulta). |
| `fuentes_respuesta` | FK a respuesta y artículo; CHECK de similitud entre 0 y 1; índice compuesto `(respuesta_id, articulo_id)`. |
| `calificaciones` | FK a respuesta y puntuación `SMALLINT` con CHECK entre 1 y 5. BE-DB-03 no define unicidad por respuesta ni por usuario. |

Para la migración, BE-DB-02 especifica `SERIAL`, `TIMESTAMP(3)`, `DECIMAL(5,4)` y `SMALLINT` donde corresponde. BE-DB-03 enumera como únicos únicamente `usuarios.correo`, `categorias.nombre` y `respuestas_ia.consulta_id`; BE-DB-04 exige los CHECK de fechas, similitud y puntuación. El DDL detallado de referencia está en [documentación de base de datos](base-de-datos/README.md); si difiere del árbol de trabajo, la discrepancia debe resolverse antes de generar la migración.

### 2.4 Reglas que el código sí aplica

| Regla | Dónde se aplica | Evidencia |
|---|---|---|
| Descripción vacía no ejecuta el flujo | Validación + servicio | `src/schemas/asistente.schema.js`, `src/services/asistente.service.js` |
| Solo artículos activos y verificados son fuentes | Servicio | `filtrarFuentesValidas` en `src/services/asistente.service.js` |
| Toda consulta tiene estado auditable | Servicio + enum | `ConsultaIA` y transición `PENDIENTE → RESPONDIDA / SIN_RESULTADOS / ERROR` |
| Umbral y `topK` se aplican dos veces | Backend y n8n | `RAG_SIMILARITY_THRESHOLD`, `RAG_TOP_K`; filtro en `filtrarFuentesValidas` |
| Fecha de resolución no anterior a creación | PostgreSQL | `CHECK` en la migración |
| Calificación entera de 1 a 5 | Validación + PostgreSQL | `calificarRespuestaSchema` y `CHECK` |
| Respuestas con DTO, sin entidades crudas | Controladores y servicios | `mapIncidente`, `mapArticulo` |
| Errores con código estable | Middleware | `src/middlewares/errorHandler.js` |
| Listados paginados | Validación | `common.schema.js`; `limit` máximo 100 |
| Desactivar un artículo lo saca de RAG | Servicio | Revalidación en cada consulta y sincronización con n8n |

### 2.5 Integraciones e infraestructura

- **n8n:** único servicio externo. Se usan `N8N_WEBHOOK_RAG_URL` y `N8N_WEBHOOK_INDEX_URL`, con timeout `N8N_TIMEOUT_MS`. No hay token interno, reintentos ni circuit breaker.
- **Qdrant y Gemini:** no hay cliente, URL ni clave en `src/` ni en `.env.example`. La documentación los ubica dentro de n8n, no en el backend.
- **Docker Compose:** solo `db` y `backend`; el stack completo (Qdrant, n8n, frontend) vive únicamente en `doc/infra.md`.
- **Variables:** `DATABASE_URL`, dos URLs de n8n, `N8N_TIMEOUT_MS`, `RAG_SIMILARITY_THRESHOLD` y `RAG_TOP_K`. Faltan `QDRANT_*`, `GEMINI_API_KEY` y `TOKEN_INTERNO_N8N`.

### 2.6 Pruebas, seed y evidencias

- **Pruebas:** 3 archivos (`schemas.test.js`, `asistente.service.test.js`, `asistente.validation.test.js`), 19 casos. Resultado del 29/11/2026: **18 pasan, 1 falla** porque el mock de Prisma no implementa `$transaction`.
- **Cobertura:** esquemas de asistente/calificación/filtros y servicio del asistente. No hay pruebas de incidentes, artículos, analítica, health, middleware de errores ni contrato OpenAPI.
- **Seed:** 5 categorías, 8 usuarios, 14 artículos (12 elegibles, 1 inactivo y 1 no verificado), 40 incidentes en 8 semanas, 5 consultas, 3 respuestas y 2 calificaciones.
- **Evidencias:** `docs/evidencias/` y `docs/postman/` solo contienen un `README.md`; no hay capturas, colecciones ni salidas SQL.
- **Calidad estática:** `npm run lint` termina sin errores. `npx prisma validate` es válido si se provee un `DATABASE_URL` ficticio; sin esa variable el CLI falla por configuración, no por el esquema.

---

## 3. Cobertura por requisito

| RF | Lo que existe | Lo que falta o no se puede probar | Veredicto |
|---|---|---|---|
| **RF01** | Alta, listado filtrado, detalle y cambio de estado. | Catálogos para poblar `categoriaId`/`usuarioId`; validación de transiciones; definición de "usuario responsable". | Parcial |
| **RF02** | CRUD, `soloElegibles`, cambio de `activo`/`verificado`, hash de contenido. | Endpoint interno para n8n; estado de indexación; garantía de que un artículo desactivado se borre de Qdrant. | Parcial |
| **RF03** | Disparo de reindexación y payload `{ articuloId, motivo, elegible, contenidoHash }`. | Flujo 1, upsert determinista, dimensión, manejo de errores y prueba de idempotencia. | No verificable |
| **RF04** | Revalidación de fuentes, umbral y `topK` en el backend. | Embedding de consulta, búsqueda Qdrant, calibración del umbral y configuración de colecciones. | Parcial |
| **RF05** | Persistencia de respuesta, pasos y fuentes; estados controlados. | Generación real y validación de que las citas del texto pertenecen a las fuentes entregadas. | Parcial |
| **RF06** | 7 KPI con SQL parametrizado y filtros comunes. | Lista oficial de indicadores; definición de tiempo de atención; periodos vacíos. | Implementado con reservas |
| **RF07** | Endpoint agregado `/api/analitica/dashboard`. | Dashboard real y verificación de que no calcula cifras por su cuenta (es frontend). | Contrato listo |
| **RF08** | Historial por incidente y calificación 1–5 persistida. | Unicidad de calificación; autenticación de quien califica; prueba de que `ERROR` no crea respuesta. | Parcial |

### 3.1 Nota sobre RF03, RF04 y RF05

El backend no genera embeddings ni consulta Qdrant. Envía la consulta a n8n y recibe un objeto con `estado`, `solucionSugerida`, `pasos` y `fuentes`. Después:

1. descarta fuentes con `articuloId` inválido o similitud bajo el umbral;
2. consulta PostgreSQL para conservar solo artículos `activo = true AND verificado = true`;
3. ordena, recorta a `RAG_TOP_K` y persiste.

Eso cumple la parte de **gobierno y auditoría** de RF04/RF05, pero no demuestra que el embedding, la búsqueda o la generación existan. La evidencia de esa mitad está en n8n, Qdrant y Gemini, que no están versionados aquí.

---

## 4. Brechas funcionales y técnicas

### 4.1 API y contrato

| ID | Brecha | Evidencia | Impacto | Prioridad |
|---|---|---|---|---|
| **B-01** | No existen `GET/POST /api/categorias` ni `GET/POST /api/usuarios`. | `src/routes/index.js`; `01-requisitos.md` RF01 | El frontend no puede poblar los formularios de incidentes sin hardcodear catálogos. | Alta |
| **B-02** | No existe `GET /api/internal/articulos-elegibles` ni un token interno para n8n. | `src/routes/index.js`; `src/config/env.js`; `01-requisitos.md` RF03 | Si n8n debe leer los elegibles del backend, el Flujo 1 no tiene contrato ni autenticación. | Alta `[PENDIENTE PROFESOR]` |
| **B-03** | No existe `GET /api/incidentes/:id/similares`. | `src/routes/incidentes.routes.js` | La colección `incidentes` no tiene forma de consultarse desde el frontend. Es una decisión de equipo, no un requisito literal. | Baja `[DECISIÓN EQUIPO]` |
| **B-04** | No hay autenticación ni roles; `usuarioId` se acepta en el cuerpo. | `src/schemas/incidente.schema.js`; `src/app.js` | Cualquiera puede registrar un incidente a nombre de otro usuario. El MVP lo asume, pero el riesgo no está cerrado. | Media `[PENDIENTE PROFESOR]` |
| **B-05** | Los nombres de endpoint de T1 no coinciden con los implementados: `/api/chat` vs `/api/asistente/consultar`; `/calificacion` vs `/calificaciones`; `/efectividad-rag` vs `/rag`. | `01-requisitos.md` §3; `src/routes/`; `docs/api-contract.md` | Un cliente que siga T1 recibe 404. T4 debe fijar una sola forma. | Media `[DECISIÓN EQUIPO]` |
| **B-06** | No hay endpoint de borrado de artículos. | `src/routes/articulos.routes.js` | RF02 no exige borrado; se cubre con `activo = false`. No es brecha funcional, pero debe decirse en el contrato. | Informativa |

### 4.2 RAG e indexación

| ID | Brecha | Evidencia | Impacto | Prioridad |
|---|---|---|---|---|
| **B-07** | Los Flujos 1 y 2 de n8n no están en el repositorio; solo se conocen sus URLs. | `src/clients/n8n.client.js`; búsqueda de workflows sin resultados | RF03–RF05 no se pueden reproducir ni auditar desde el código entregado. | Crítica `[POR VERIFICAR]` |
| **B-08** | No hay cliente ni configuración de Qdrant o Gemini en el backend. | `src/clients/`; `.env.example` | Si n8n es el dueño de esa integración, es correcto; si no, falta la mitad del sistema. La frontera no está demostrada. | Crítica `[DECISIÓN EQUIPO]` |
| **B-09** | No se persiste `indice_pendiente` ni `fecha_indexado`; un fallo de n8n solo se registra en consola. | `src/services/articulos.service.js`; `prisma/schema.prisma` | No hay forma de saber qué artículos quedaron sin indexar ni de reintentar de forma acotada. | Alta |
| **B-10** | La idempotencia no está probada: el backend envía un ID y un hash, pero el upsert ocurre en n8n. | `src/services/articulos.service.js`; `docs/reglas-negocio.md` RN-06 | No se puede afirmar que reejecutar no duplique puntos. Falta V-03. | Alta |
| **B-11** | El umbral `0.68` es un valor por defecto sin resultados de calibración. | `src/config/env.js`; `doc/n8n.md` §4; `doc/testing.md` | Existe un plan de calibración, pero no la tabla ejecutada que justifique el valor. | Alta `[POR VERIFICAR]` |
| **B-12** | El backend no configura modelo, dimensión ni nombre de colección de embeddings; solo los menciona la documentación de n8n. | `src/config/env.js`; `doc/n8n.md` | No se puede verificar desde el código que la dimensión del vector coincida con la colección. | Alta `[POR VERIFICAR]` |
| **B-13** | El backend no valida que el texto generado cite solo las fuentes entregadas. | `src/services/asistente.service.js` | RF05 exige que toda referencia pertenezca al conjunto validado; hoy se confía en el texto de n8n. | Alta |
| **B-14** | `RAG_TOP_K` acepta 1–10; T1 exige 3–5. | `src/config/env.js`; `01-requisitos.md` RF04 | Una configuración de 1 o 10 no cumple el requisito, aunque el default sea 5. | Media |
| **B-15** | No se validan los `pasos` devueltos por n8n más allá de que sean un arreglo. | `src/services/asistente.service.js` | Se pueden persistir pasos vacíos o no textuales sin error. | Baja |

### 4.3 Datos y reglas de negocio

| ID | Brecha | Evidencia | Impacto | Prioridad |
|---|---|---|---|---|
| **B-16** | `PATCH /api/incidentes/:id/estado` acepta cualquier estado del enum, sin matriz de transiciones. | `src/services/incidentes.service.js` | Se puede pasar de `CERRADO` a `ABIERTO` o saltar pasos sin regla. | Alta `[PENDIENTE PROFESOR]` |
| **B-17** | Al reabrir un incidente se borra `fecha_resolucion`; no queda historial de la resolución anterior. | `src/services/incidentes.service.js` | Se pierde trazabilidad si un incidente se reabre. Es una decisión de diseño, no un fallo del enunciado. | Media `[DECISIÓN EQUIPO]` |
| **B-18** | No hay restricción única de calificación por respuesta. | `prisma/schema.prisma`; migración | Una respuesta puede tener varias calificaciones y el KPI las pondera todas. | Alta `[PENDIENTE PROFESOR]` |
| **B-19** | El artículo usa `activo` + `verificado`, no el campo `estado` que menciona §7 del enunciado. | `prisma/schema.prisma`; `01-requisitos.md` VAC-09 | La interpretación es razonable, pero no está aprobada. | Media `[PENDIENTE PROFESOR]` |
| **B-20** | "Usuario responsable" se modela como un único `usuario_id`; no distingue quien reporta de quien atiende. | `prisma/schema.prisma`; RF01 | Afecta filtros y reportes por usuario. | Media `[PENDIENTE PROFESOR]` |
| **B-21** | No existe `fecha_inicio_atencion`; el KPI de tiempo promedio asume creación → resolución. | `src/services/analitica.service.js`; `01-requisitos.md` VAC-11 | Si el profesor define otro inicio, la fórmula cambia. | Media `[PENDIENTE PROFESOR]` |
| **B-22** | `contenido_hash` es nullable aunque el seed y los servicios siempre lo calculan. | `prisma/schema.prisma` | Filas antiguas o cargadas por SQL podrían quedar sin hash y romper la deduplicación. | Baja |

### 4.4 Analítica

| ID | Brecha | Evidencia | Impacto | Prioridad |
|---|---|---|---|---|
| **B-23** | La lista oficial de indicadores de §6 sigue vacía; se implementaron 7 KPI por propuesta del equipo. | `01-requisitos.md` VAC-03; `src/services/analitica.service.js` | No se puede afirmar que los KPI cubran lo pedido. | Alta `[PENDIENTE PROFESOR]` |
| **B-24** | Las semanas sin incidentes no se rellenan con cero; la serie solo devuelve semanas con datos. | `obtenerTendenciaSemanal` | Un gráfico puede mostrar huecos o una línea engañosa. T1 permite documentar la omisión, pero no está documentada. | Media |
| **B-25** | Los filtros de fecha usan `fecha_creacion` para incidentes y `consulta.fecha` para RAG. | `whereIncidentes`, `whereConsultas` | Es coherente, pero debe explicarse en el contrato para que el dashboard no mezcle semánticas. | Baja |
| **B-26** | No hay comparación automática KPI vs SQL directo. | `tests/` | La Prueba #5 y V-04 no tienen evidencia ejecutada. | Alta |

### 4.5 Calidad, infraestructura y documentación

| ID | Brecha | Evidencia | Impacto | Prioridad |
|---|---|---|---|---|
| **B-27** | `npm test` falla: el mock de Prisma no implementa `$transaction`. | `tests/unit/asistente.service.test.js` | El camino exitoso del asistente no queda verificado; un CI bloquearía la entrega. | Alta |
| **B-28** | Cobertura insuficiente: no hay pruebas de incidentes, artículos, analítica, health ni errores. | `tests/` | RN-04 solo se prueba parcialmente (umbral, no `topK`); RN-05 y RN-11 no tienen evidencia automatizada. | Alta |
| **B-29** | `docs/evidencias/` y `docs/postman/` están vacíos. | Solo `README.md` en cada carpeta | Las 10 pruebas funcionales no tienen captura, colección ni salida SQL. | Alta |
| **B-30** | `docker-compose.yml` no levanta Qdrant ni n8n. | `docker-compose.yml` | El stack completo no es reproducible con un solo comando; depende de `doc/infra.md`. | Media |
| **B-31** | `.env.example` no declara `QDRANT_*`, `GEMINI_API_KEY` ni `TOKEN_INTERNO_N8N`. | `.env.example` | Si el backend o n8n los necesitan, el arranque no está documentado de forma completa. | Media |
| **B-32** | No hay pipeline de CI ni umbral de cobertura. | Repositorio | La calidad depende de ejecución manual. | Media |
| **B-33** | No hay identificador de correlación por petición; solo logs HTTP y de errores. | `src/app.js`; `src/middlewares/errorHandler.js` | RNF-03 pide trazabilidad; hoy no se puede seguir una consulta por su ID en los logs. | Media |
| **B-34** | `docs/areas-y-tareas.md` afirma que `npm test` cubre los 4 caminos RAG; el camino exitoso falla. | `areas-y-tareas.md` BE-RAG-08/BE-QA-03 | La documentación de calidad no coincide con la ejecución real. | Media |
| **B-35** | `README.md` §5 dice que BE-API cubre usuarios y categorías, pero no hay endpoints ni tareas de API para ellos. | `README.md`; `areas-y-tareas.md` | El plan de trabajo tiene un hueco que el frontend ya necesita. | Media |
| **B-36** | `doc/SCRUM.md` mantiene Sprint 1 como "Planificado" y las historias como "Por hacer", aunque el código ya existe. | `doc/SCRUM.md` | El estado del proyecto no es confiable para la evaluación. | Baja |

---

## 5. Contradicciones

### 5.1 Contra el enunciado

Estas contradicciones ya estaban registradas en T1. Se repiten aquí porque el código tomó una interpretación y esa interpretación no debe confundirse con un requisito aprobado.

| ID | Qué dice el enunciado | Qué hace el código o la documentación | Marcador |
|---|---|---|---|
| **C-01** | §3, §7, §11 y entregables piden **Spring Boot** y **relaciones JPA**. | Backend Node.js + Express + Prisma. | `[PENDIENTE PROFESOR]` (VAC-06) |
| **C-02** | RF03 y §11 nombran **OpenRouter** para embeddings. | La documentación adopta Gemini y deja OpenRouter como alternativa no activa. | `[PENDIENTE PROFESOR]` + `[DECISIÓN EQUIPO]` (VAC-07) |
| **C-03** | §11 exige artículos **activos**; RF02 exige **activos y verificados**. | El código exige ambos. | `[PENDIENTE PROFESOR]` (VAC-08) |
| **C-04** | §7 describe `ArticuloConocimiento` con un campo `estado`. | El modelo usa `activo` + `verificado`. | `[PENDIENTE PROFESOR]` (VAC-09) |
| **C-05** | §6 debía listar los indicadores; la sección está vacía. | Se implementaron 7 KPI propuestos por el equipo. | `[PENDIENTE PROFESOR]` (VAC-03) |
| **C-06** | §8 debía describir los Flujos 1 y 2; la sección está vacía. | Solo existen URLs de webhook y documentación descriptiva. | `[PENDIENTE PROFESOR]` (VAC-04) |
| **C-07** | §9 debía fijar volúmenes y distribución de datos iniciales; está vacía. | El seed usa 40 incidentes, 14 artículos y 8 semanas por decisión del equipo. | `[PENDIENTE PROFESOR]` (VAC-05) |
| **C-08** | RF01 dice "usuario responsable" sin distinguir reporta/atiende. | Un solo `usuario_id`. | `[PENDIENTE PROFESOR]` (VAC-10) |
| **C-09** | RF06 dice "tiempos promedio de atención" sin definir el inicio del reloj. | Se mide creación → resolución. | `[PENDIENTE PROFESOR]` (VAC-11) |
| **C-10** | RF08 no define si una respuesta admite una o varias calificaciones. | Se permiten varias. | `[PENDIENTE PROFESOR]` (VAC-12) |
| **C-11** | No se define autenticación ni roles. | No hay login; el usuario se envía en el cuerpo. | `[PENDIENTE PROFESOR]` (VAC-14) |
| **C-12** | La rúbrica de cierre quedó vacía. | No hay criterio de nota que el backend pueda verificar. | `[PENDIENTE PROFESOR]` (VAC-13) |

### 5.2 Internas: T1, documentación del backend y código

| ID | Contradicción | Evidencia | Qué hay que decidir |
|---|---|---|---|
| **D-01** | T1 DE-01 dice Node.js **sin framework web**; el código usa Express. | `01-requisitos.md` §8; `package.json`; `src/app.js` | O se actualiza T1 para aceptar Express, o se refactoriza el servidor. `[DECISIÓN EQUIPO]` + `[PENDIENTE PROFESOR]` |
| **D-02** | T1 DE-02 define PostgreSQL con SQL parametrizado; el código auditado usa Prisma. | `01-requisitos.md` §8; `prisma/schema.prisma` | Decisión posterior: se mantiene PostgreSQL con el paquete `postgres`; la persistencia actual debe migrarse desde Prisma. |
| **D-03** | T1 DE-03 dice validación propia y una librería externa solo si el profesor la aprueba; el código usa `express-validator` en todas las rutas. | `01-requisitos.md` §8; `src/schemas/` | O se aprueba `express-validator`, o se reemplaza. `[DECISIÓN EQUIPO]` + `[PENDIENTE PROFESOR]` |
| **D-04** | T1 propone `/api/chat`, `/calificacion` y `/efectividad-rag`; el código y `api-contract.md` usan `/api/asistente/consultar`, `/calificaciones` y `/rag`. | `01-requisitos.md` §3; `src/routes/`; `docs/api-contract.md` | T4 debe fijar una sola forma y corregir la otra. `[DECISIÓN EQUIPO]` |
| **D-05** | La numeración RN no coincide: T1 RN-09 es la calificación 1–5; `docs/reglas-negocio.md` RN-09 son fallos de n8n/Gemini. | `01-requisitos.md` §4; `docs/reglas-negocio.md` | Unificar la tabla RN antes de T9; hoy la trazabilidad es ambigua. `[DECISIÓN EQUIPO]` |
| **D-06** | `README.md` dice "stack definitivo" y que "sustituye por completo" Spring Boot; T1 mantiene la decisión como pendiente de aval. | `README.md`; `01-requisitos.md` §8 | Suavizar el README o dejar el marcador visible. `[PENDIENTE PROFESOR]` |
| **D-07** | `docs/reglas-negocio.md` declara RN-01 a RN-12, pero T1 define RN-01 a RN-14 con otros significados. | Ambos documentos | Misma decisión que D-05. |
| **D-08** | `docs/areas-y-tareas.md` dice que el backend cubre usuarios/categorías y que las pruebas RAG están completas; el código no tiene esos endpoints y una prueba falla. | `areas-y-tareas.md`; `tests/` | Corregir el plan o completar el código; no dejar la afirmación como evidencia. |

---

## 6. Necesidades del frontend detectadas en `doc/`

| Vista / necesidad | Lo que espera el frontend | Estado en el backend | Bloqueo |
|---|---|---|---|
| Alta de incidentes | Lista de categorías y usuarios para poblar selects. | No hay endpoints de catálogos. | **Sí** (B-01) |
| Filtros de incidentes | `fechaInicio`, `fechaFin`, `categoriaId`, `prioridad`, `estado`, paginación. | Implementado. | No |
| Cambio de estado | `PATCH /api/incidentes/:id/estado` y fecha de resolución calculada. | Implementado, sin matriz de transiciones. | Parcial |
| Base de conocimiento | CRUD y toggles `activo`/`verificado`. | Implementado. | No |
| Asistente | `POST /api/asistente/consultar` con `{ incidenteId, descripcion }`; estados `RESPONDIDA`, `SIN_RESULTADOS`, `ERROR`; fuentes con título y similitud. | Implementado; depende de n8n para responder. | Parcial (B-07) |
| Historial | `GET /api/incidentes/:id/asistencias` con fecha, pregunta, estado, respuesta y calificaciones. | Implementado. | No |
| Calificación | `POST /api/respuestas/:id/calificaciones` con 1–5 y comentario. | Implementado; sin unicidad. | Parcial (B-18) |
| Dashboard | `/api/analitica/*` con los mismos filtros y sin cálculos locales. | Implementado; 7 KPI. | Parcial (B-23) |
| Regla de red | Todo pasa por `/api/*`; nada de n8n, Qdrant ni Gemini en el navegador. | Se cumple: el frontend solo conoce el backend. | No |
| Autenticación | No definida en el enunciado. | No implementada en la fecha histórica del diagnóstico. | `[PENDIENTE PROFESOR]` |

**Consecuencia práctica:** el frontend puede avanzar con incidentes, conocimiento, asistente, historial y dashboard si acepta catálogos temporales. No puede cerrar el alta de incidentes sin una fuente real de categorías y usuarios.

---

## 7. Prioridad sugerida para las siguientes tareas

No es una planificación definitiva; es el orden mínimo para que T4 (contrato), T5 (RAG) y T9 (pruebas) no construyan sobre una base contradictoria.

| Prioridad | Qué resolver | Por qué |
|---|---|---|
| **P0** | D-01 a D-03: decidir si T1 se corrige o el código se refactoriza. | Sin esto, cualquier documento posterior puede contradecir el stack aprobado. |
| **P0** | B-07/B-08: decidir quién es dueño de Qdrant y Gemini y versionar o documentar los flujos de n8n. | RF03–RF05 no son auditables hoy. |
| **P0** | B-27: reparar la prueba que falla y dejar `npm test` en verde. | Es la evidencia mínima de calidad. |
| **P1** | B-01/B-02: catálogos y endpoint interno con token. | Desbloquean frontend y Flujo 1. |
| **P1** | B-09/B-10/B-11/B-12: estado de indexación, idempotencia, umbral y dimensión. | Son los criterios verificables de RF03/RF04. |
| **P1** | B-16/B-18: transiciones de estado y unicidad de calificación. | Cierran decisiones de negocio que hoy quedan abiertas. |
| **P1** | B-29/B-30/B-31: evidencias, Compose completo y variables. | Permiten reproducir y probar el sistema completo. |
| **P2** | B-03, B-04, B-17, B-33: similares, autenticación, historial de reapertura y correlación. | Mejoran alcance y trazabilidad, pero no bloquean el MVP. |

---

## 8. Verificación de esta fase

| Comprobación | Resultado |
|---|---|
| Lectura de `src/`, `prisma/` y `tests/` (rutas, controladores, servicios, esquemas, clientes, configuración, migración, seed y OpenAPI). | Hecha. |
| Lectura de `docs/` (`README`, `api-contract`, `arquitectura`, `reglas-negocio`, `areas-y-tareas`). | Hecha. |
| Lectura de `doc/` (`backend`, `frontend`, `n8n`, `infra`, `testing`, `SCRUM`). | Hecha. |
| `npm test` | 19 pruebas: 18 pasan, 1 falla (`prisma.$transaction is not a function`). |
| `npm run lint` | Sin errores. |
| `npx prisma validate` con `DATABASE_URL` ficticio | Esquema válido. |
| Cambios en código de aplicación | Ninguno. |
| Archivos modificados en esta fase | `docs/02-brechas.md`. |

---

## 9. Marcadores abiertos en este documento

| Marcador | Dónde aparece | Qué falta |
|---|---|---|
| `[PENDIENTE PROFESOR]` | Stack, n8n, indicadores, calificación única, autenticación, volúmenes, "usuario responsable", tiempo de atención. | Respuesta del profesor o del enunciado completo. |
| `[POR VERIFICAR]` | Modelo y dimensión de Gemini, colecciones y dimensión de Qdrant, flujos de n8n, calibración del umbral. | Documentación oficial vigente y ejecución de los flujos. |
| `[DECISIÓN EQUIPO]` | Nombres de endpoint, endpoint de similares, token interno, actualización de T1, numeración RN. | Acta o ADR del equipo. |

---

## 10. Historial de cambios

| Fecha | Cambio | Autor |
|---|---|---|
| 29/11/2026 | Creación de la Fase B: inventario, brechas, contradicciones y necesidades del frontend. | Codex (borrador para revisión del equipo). |
