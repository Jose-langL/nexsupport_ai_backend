# Backend Next Support — Node.js

API REST del proyecto **Next Support**. Este repositorio contiene la implementación completa del backend y toda su documentación técnica. Sustituye por completo la propuesta anterior basada en Java/Spring Boot.

> [!IMPORTANT]
> **Frontera arquitectónica:** el frontend solo puede llamar a `/api/*` de este backend. El backend es el único que habla con PostgreSQL, n8n, Qdrant y Gemini. Ninguna URL ni clave de esos servicios se expone al navegador.

---

## 1. Stack definitivo

| Pieza | Tecnología | Versión objetivo | Uso concreto |
|---|---|---|---|
| Runtime | Node.js | >= 20 LTS | Ejecución del servidor y scripts |
| Framework HTTP | Express | 4.x | Routers, middlewares, CORS, JSON |
| Driver SQL | `postgres` (Postgres.js) | — | Conexión PostgreSQL y consultas SQL parametrizadas |
| Base de datos | PostgreSQL | 16 | Fuente de verdad relacional; esquema y seed en SQL |
| Validación | Zod | 3.x | Body, query y params tipados en runtime |
| Documentación API | OpenAPI 3 + Swagger UI | — | `/api/docs` y `/api/openapi.json` |
| Cliente HTTP | `fetch` nativo + `AbortController` | Node >= 18 | Webhooks de n8n con timeout |
| Pruebas | Vitest + Supertest | — | Unitarias de esquemas/servicios e integración |
| Logs | morgan | — | Trazas HTTP en desarrollo/producción |
| Autenticación | Login de usuarios activos | — | `usuarios.activo` y `areas.activo`; mecanismo de sesión `[DECISIÓN EQUIPO]` |
| Contenedores | Docker + Docker Compose | — | `backend` + `db` para desarrollo local |

### ¿Por qué este stack?

- **Un solo lenguaje (JavaScript)** para frontend y backend: menos fricción para el equipo y para la evaluación.
- **Express** es explícito y fácil de auditar: cada capa se ve en un archivo pequeño.
- **PostgreSQL + SQL versionado** mantienen el modelo relacional y permiten verificar directamente las consultas de analítica. No se usará Prisma ni otro ORM.
- **Zod** hace que las validaciones sean código ejecutable y no solo documentación.

Las decisiones completas están en [docs/arquitectura.md](docs/arquitectura.md).

---

## 2. Estructura del proyecto

```text
.
├── README.md                     # Este documento
├── AI_USAGE.md                   # Registro de uso de IA
├── package.json                  # Scripts y dependencias
├── .env.example                  # Variables requeridas (sin secretos reales)
├── Dockerfile                    # Imagen de producción
├── docker-compose.yml            # PostgreSQL + API para desarrollo local
├── eslint.config.js
├── vitest.config.js
├── database/
│   ├── schema.sql                # Esquema PostgreSQL: nueve entidades, FKs e índices
│   └── seed.sql                  # Datos sintéticos para desarrollo
├── src/
│   ├── app.js                    # Composición de Express
│   ├── server.js                 # Arranque y apagado ordenado
│   ├── config/
│   │   ├── env.js                # Validación de variables con Zod
│   │   └── db.js                 # Conexión PostgreSQL (objetivo)
│   ├── routes/                   # Un router por área funcional
│   ├── controllers/              # Traducción HTTP -> servicio
│   ├── services/                 # Reglas de negocio
│   ├── schemas/                  # Validaciones Zod
│   ├── middlewares/              # validate, notFound, errorHandler
│   ├── clients/                  # n8n.client.js
│   ├── constants/                # Enums de dominio
│   ├── utils/                    # asyncHandler, hash, texto
│   └── docs/openapi.js           # Especificación Swagger
├── tests/
│   ├── setup.js
│   └── unit/                     # Pruebas de esquemas y servicios
└── docs/
    ├── 00-proyecto.md            # Visión general del proyecto
    ├── 01-requisitos.md          # RF, RN, TF, RNF y trazabilidad
    ├── 02-brechas.md             # Diagnóstico de brechas
    ├── areas-y-tareas.md         # Áreas, tareas por persona y criterios
    ├── api-contract.md           # Contratos HTTP completos
    ├── reglas-negocio.md         # RN-01 a RN-12 y su enforcement
    ├── arquitectura.md           # Capas, flujos y ADRs
    ├── base-de-datos/            # Modelo relacional, login y calificaciones
    │   └── README.md
    ├── evidencias/               # Evidencias de pruebas
    └── postman/                  # Colección Postman
```

---

## 3. Puesta en marcha

### 3.1 Requisitos

- Node.js >= 20 y npm >= 10.
- PostgreSQL 16 (local o vía Docker).
- n8n disponible para probar el asistente RAG (opcional para CRUD y analítica).

### 3.2 Instalación local

```bash
cp .env.example .env          # completar DATABASE_URL y URLs de n8n
npm install
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/seed.sql
npm run dev                   # API en http://localhost:3000/api
```

Comprobaciones rápidas:

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/analitica/dashboard
```

Swagger UI: <http://localhost:3000/api/docs>

### 3.3 Con Docker Compose (solo backend + BD)

```bash
cp .env.example .env
docker compose up --build
docker compose run --rm backend npm run db:seed
```

> El `docker-compose.yml` de la raíz levanta **solo** `db` y `backend`. El stack completo (Qdrant, n8n y frontend) no está definido en este repositorio.

### 3.4 Pruebas

```bash
npm test              # Vitest (unitarias)
npm run test:watch    # modo interactivo
npm run lint          # ESLint
```

Las pruebas unitarias no necesitan PostgreSQL ni n8n: mockean la capa de persistencia y el cliente HTTP.

---

## 4. Variables de entorno

Todas se validan al arrancar en `src/config/env.js`. Si falta una obligatoria, el proceso termina con un mensaje explícito.

| Variable | Obligatoria | Ejemplo | Uso |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development` / `test` / `production` |
| `PORT` | No | `3000` | Puerto HTTP |
| `LOG_LEVEL` | No | `info` | Nivel de logs |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Orígenes permitidos (coma) |
| `DATABASE_URL` | **Sí** | `postgresql://user:pass@localhost:5432/next_support` | Conexión del driver `postgres` |
| `N8N_WEBHOOK_RAG_URL` | **Sí** | `http://localhost:5678/webhook/rag-asistente` | Flujo 2 |
| `N8N_WEBHOOK_INDEX_URL` | **Sí** | `http://localhost:5678/webhook/indexar-articulos` | Flujo 1 |
| `N8N_TIMEOUT_MS` | No | `30000` | Timeout de n8n |
| `RAG_SIMILARITY_THRESHOLD` | No | `0.68` | Umbral calibrado |
| `RAG_TOP_K` | No | `5` | Máximo de fuentes |

> [!CAUTION]
> `.env` está en `.gitignore`. El repositorio solo contiene `.env.example` con valores ficticios. Nunca se versionan `GEMINI_API_KEY`, contraseñas ni tokens.

---

## 5. Áreas del backend

El backend se divide en **7 áreas técnicas**. Cada una tiene tareas con ID, archivos, criterio de aceptación, dependencia y estimación en [docs/areas-y-tareas.md](docs/areas-y-tareas.md).

| Código | Área | Responsabilidad principal | Archivos clave |
|---|---|---|---|
| **BE-INF** | Infraestructura y configuración | Arranque, entorno, Docker, CORS, health, logs | `src/app.js`, `src/server.js`, `src/config/`, `Dockerfile` |
| **BE-DB** | Datos y persistencia | Modelo relacional, SQL, restricciones, seed y driver `postgres` | `database/`, `src/config/db.js` |
| **BE-API** | API Core | Incidentes, artículos, usuarios, categorías | `routes/`, `controllers/`, `services/incidentes`, `services/articulos`, `schemas/` |
| **BE-RAG** | Asistente IA | Cliente n8n, estados, fuentes, historial, calificación | `src/clients/`, `services/asistente.service.js` |
| **BE-ANA** | Analítica | KPI SQL verificables y endpoints `/analitica` | `services/analitica.service.js` |
| **BE-QA** | Calidad | Vitest, Supertest, OpenAPI, Postman, evidencias | `tests/`, `src/docs/openapi.js` |
| **BE-DOC** | Documentación y Git | READMEs, contratos, ADRs, `AI_USAGE.md` | `docs/`, `README.md` |

### Áreas funcionales del dominio

| Área funcional | Requerimientos | Dónde vive en el backend |
|---|---|---|
| Gestión de incidentes | RF01 | `services/incidentes.service.js` |
| Base de conocimiento | RF02, RF03 | `services/articulos.service.js` |
| Asistente RAG | RF04, RF05 | `services/asistente.service.js` + `clients/n8n.client.js` |
| Historial y evaluación | RF08 | `services/asistente.service.js` (historial y calificación) |
| Análisis de datos | RF06, RF07 | `services/analitica.service.js` |
| Seguridad y trazabilidad | Reglas arquitectónicas | `middlewares/`, `config/env.js`, `docs/reglas-negocio.md` |

---

## 6. Endpoints implementados

| Método | Ruta | Requerimiento | Descripción |
|---|---|---|---|
| `GET` | `/api/health` | — | Estado de API y PostgreSQL |
| `POST` | `/api/incidentes` | RF01 | Crear incidente |
| `GET` | `/api/incidentes` | RF01 | Listar con filtros y paginación |
| `GET` | `/api/incidentes/:id` | RF01 | Detalle + consultas IA |
| `PATCH` | `/api/incidentes/:id/estado` | RF01 | Cambiar estado y fecha de resolución |
| `GET` | `/api/incidentes/:id/asistencias` | RF08 | Historial de asistencias |
| `POST` | `/api/articulos` | RF02 | Crear artículo (calcula hash) |
| `GET` | `/api/articulos` | RF02 | Listar / filtrar elegibles |
| `GET` | `/api/articulos/:id` | RF02 | Detalle |
| `PUT` | `/api/articulos/:id` | RF02 | Actualizar y recalcular hash |
| `PATCH` | `/api/articulos/:id/estado` | RF02 | Activar/verificar |
| `POST` | `/api/articulos/reindexar` | RF03 | Disparar Flujo 1 de n8n |
| `POST` | `/api/asistente/consultar` | RF04, RF05 | Consulta RAG validada |
| `POST` | `/api/respuestas/:id/calificaciones` | RF08 | Calificar 1–5 (una vez por usuario; repetir actualiza) |
| `GET` | `/api/analitica/resumen` | RF06 | KPI-01/02/03 |
| `GET` | `/api/analitica/tendencia-semanal` | RF06 | KPI-04 |
| `GET` | `/api/analitica/por-categoria` | RF06 | KPI-05 |
| `GET` | `/api/analitica/rag` | RF06 | KPI-06 |
| `GET` | `/api/analitica/calificaciones` | RF06 | KPI-07 |
| `GET` | `/api/analitica/dashboard` | RF06, RF07 | Todos los KPI en una respuesta |

Contratos detallados, ejemplos y códigos de error: [docs/api-contract.md](docs/api-contract.md).

### Autenticación y calificaciones (objetivo)

- **Login:** usuarios y áreas tienen un campo `activo`. Solo un usuario con `activo = true` puede iniciar sesión; el mecanismo de sesión/token está `[DECISIÓN EQUIPO]`.
- **Áreas:** pasan de texto libre en `usuarios.area` a una tabla `areas` con `activo`, para no ofrecer áreas deshabilitadas en altas y filtros.
- **Calificaciones:** un usuario puede calificar respuestas distintas, pero **solo una vez la misma respuesta**. La unicidad es `UNIQUE (usuario_id, respuesta_id)` y la segunda calificación actualiza la fila existente.
- **Estado:** el esquema actual todavía no aplica estos cambios; el modelo y el DDL propuesto están en [docs/base-de-datos/README.md](docs/base-de-datos/README.md).

---

## 7. Flujo de una consulta RAG

```text
Frontend
  │  POST /api/asistente/consultar { incidenteId, descripcion }
  ▼
Express + Zod (descripción no vacía)
  │
  ▼
asistente.service.js
  1. Verifica que el incidente exista.
  2. Crea ConsultaIA (PENDIENTE).
  3. Llama a n8n Flujo 2 con { consultaId, incidenteId, descripcion, topK, umbral }.
  │
  ▼
n8n → Gemini (RETRIEVAL_QUERY) → Qdrant (topK + umbral) → Gemini (RAG)
  │
  ▼
asistente.service.js
  4. filtrarFuentesValidas(): consulta PostgreSQL y conserva solo
     artículos con activo = true AND verificado = true.
  5. Sin fuentes → ConsultaIA = SIN_RESULTADOS (sin inventar).
     Con fuentes → guarda RespuestaIA + FuenteRespuesta,
     actualiza ConsultaIA = RESPONDIDA.
     Formato inválido de n8n → 502 N8N_RESPUESTA_INVALIDA.
     Error/timeout → ConsultaIA = ERROR + HTTP 502/504.
```

La base relacional siempre gana: aunque Qdrant devuelva un artículo, si en PostgreSQL está inactivo o no verificado, se descarta.

---

## 8. Convenciones de código

1. **ESM obligatorio:** `import`/`export`, `"type": "module"` en `package.json`.
2. **Capas:** router → controller → service → repositorio SQL (`postgres`). Los controladores no contienen reglas de negocio.
3. **Validación:** toda entrada pasa por Zod en `src/schemas/`. No se confía en el frontend.
4. **Errores:** `AppError` con `statusCode` y `code` estable. El handler central traduce errores de PostgreSQL y Zod.
5. **Respuesta exitosa:** `{ "data": ... }`; listas añaden `paginacion`.
6. **Respuesta de error:** `{ "error": { "code", "message", "details"? } }`.
7. **Fechas:** ISO-8601 en JSON; `TIMESTAMP(3)` en PostgreSQL.
8. **Nombres:** tablas y columnas en `snake_case`; campos de API en `camelCase`.
9. **Secretos:** solo por variables de entorno; nunca en logs ni en respuestas.
10. **Commits:** Conventional Commits (`feat(backend): ...`, `fix(rag): ...`, `test(api): ...`).

---

## 9. Calidad y evidencias mínimas

- [ ] `npm test` en verde.
- [ ] `npm run lint` sin errores.
- [ ] Swagger responde en `/api/docs` y documenta todos los endpoints.
- [ ] Colección Postman con las 10 pruebas funcionales.
- [ ] Evidencia de las pruebas #6, #7, #8 y #10 (las que dependen del backend).
- [ ] Cero secretos en el repositorio.
- [ ] `AI_USAGE.md` actualizado por sprint.

---

## 10. Documentación relacionada

| Documento | Contenido |
|---|---|
| [docs/01-requisitos.md](docs/01-requisitos.md) | RF01–RF08, reglas de negocio, pruebas funcionales, RNF y trazabilidad. |
| [docs/02-brechas.md](docs/02-brechas.md) | Inventario de lo existente, brechas y contradicciones detectadas. |
| [docs/areas-y-tareas.md](docs/areas-y-tareas.md) | Las 7 áreas, 48 tareas específicas, asignación por persona y criterios de aceptación. |
| [docs/api-contract.md](docs/api-contract.md) | Contratos HTTP, ejemplos request/response y errores. |
| [docs/reglas-negocio.md](docs/reglas-negocio.md) | RN-01 a RN-12, dónde se aplican y qué prueba las valida. |
| [docs/arquitectura.md](docs/arquitectura.md) | Capas, flujos, decisiones (ADRs) y seguridad. |
| [docs/base-de-datos/README.md](docs/base-de-datos/README.md) | Modelo relacional, `activo` en usuarios y áreas, login y unicidad de calificaciones. |
