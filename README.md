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
| Validación | `express-validator` | 7.x | Body, query y params con cadenas declarativas |
| Límite de peticiones | `express-rate-limit` | 8.x | 120 peticiones por minuto y por IP |
| Cabeceras de seguridad | Middleware propio | — | CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy` |
| Documentación API | OpenAPI 3 + Swagger UI | — | `/api/docs` y `/api/openapi.json` |
| Cliente HTTP | `fetch` nativo + `AbortController` | Node >= 18 | Webhooks de n8n con timeout |
| Pruebas | Vitest + Supertest | — | Unitarias de validación/servicios e integración |
| Logs | Middleware propio `requestLogger` | — | Método, ruta, estado, duración y `x-request-id` |
| Autenticación | JWT + bcrypt | — | Login con `password_hash` bcrypt y token Bearer; roles `ADMINISTRADOR`/`USUARIO`; `/api/internal/*` usa token de servicio |
| Contenedores | Docker + Docker Compose | — | `backend` + `db` para desarrollo local |

### ¿Por qué este stack?

- **Un solo lenguaje (JavaScript)** para frontend y backend: menos fricción para el equipo y para la evaluación.
- **Express** es explícito y fácil de auditar: cada capa se ve en un archivo pequeño.
- **PostgreSQL + SQL versionado** mantienen el modelo relacional y permiten verificar directamente las consultas de analítica. No se usará Prisma ni otro ORM.
- **`express-validator`** declara las reglas de cada endpoint junto a la ruta y conserva los mensajes por campo.
- **`express-rate-limit` y middlewares propios** cubren límite de peticiones, cabeceras de seguridad y trazas HTTP sin dependencias adicionales.

Las decisiones completas están en [docs/arquitectura.md](docs/arquitectura.md).

---

## 2. Estructura del proyecto

```text
.
├── README.md                     # Este documento
├── package.json                  # Scripts y dependencias
├── .env.example                  # Variables requeridas (sin secretos reales)
├── Dockerfile                    # Imagen de producción
├── docker-compose.yml            # PostgreSQL + API para desarrollo local
├── eslint.config.js
├── vitest.config.js
├── database/
│   ├── schema.sql                # Esquema PostgreSQL: nueve entidades, FKs e índices
│   └── seed.sql                  # Datos sintéticos para desarrollo
├── scripts/
│   ├── migrate.js                # Aplica schema.sql solo si la BD está vacía
│   └── seed.js                   # Aplica seed.sql (idempotente por TRUNCATE)
├── src/
│   ├── app.js                    # Composición de Express
│   ├── server.js                 # Arranque y apagado ordenado
│   ├── config/
│   │   ├── env.js                # Validación de variables sin dependencias
│   │   └── db.js                 # Conexión PostgreSQL (Postgres.js)
│   ├── routes/                   # Un router por área funcional
│   ├── controllers/              # Traducción HTTP -> servicio
│   ├── services/                 # Reglas de negocio y SQL
│   ├── schemas/                  # Cadenas de express-validator
│   ├── middlewares/              # validate, rateLimit, headers, logger, errores
│   ├── clients/                  # n8n.client.js y errores del cliente
│   ├── constants/                # Enums de dominio
│   ├── errors/                   # AppError
│   ├── utils/                    # asyncHandler, hash, formato, mappers, SQL
│   └── docs/openapi.js           # Especificación Swagger
├── tests/
│   ├── setup.js
│   └── unit/                     # Pruebas de esquemas, servicio RAG y HTTP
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

- Node.js >= 24 y npm >= 10.
- PostgreSQL 16 (local o vía Docker).
- n8n disponible para probar el asistente RAG (opcional para CRUD y analítica).

### 3.2 Instalación local

```bash
cp .env.example .env          # completar DATABASE_URL y los secretos; n8n es opcional
npm install
npm run db:migrate            # aplica las migraciones SQL pendientes
npm run db:seed               # carga los datos sintéticos
npm run dev                   # API en http://localhost:3000/api
```

Si prefieres `psql`, los scripts equivalen a ejecutar `database/schema.sql` y luego
`database/seed.sql` con `-v ON_ERROR_STOP=1`. El seed es destructivo: trunca las
nueve tablas antes de insertar.

Comprobaciones rápidas:

```bash
curl http://localhost:3000/api/health

TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"correo":"ana.morales@example.com","password":"NextSupport#2026"}' \
  | jq -r '.data.token')

curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/analitica/dashboard
```

Swagger UI: <http://localhost:3000/api/docs>

### 3.3 Con Docker Compose (backend + servicios remotos)

```bash
cp .env.example .env
```

Completa el URI remoto de Aiven en `DATABASE_URL` y crea secretos aleatorios para `JWT_SECRET` e `INTERNAL_API_TOKEN`. Para generar esos secretos ejecuta `openssl rand -hex 32` dos veces; configura el mismo `INTERNAL_API_TOKEN` en n8n. Las URL de n8n pueden quedar vacías mientras no uses RAG ni indexación. Si las configuras, genera también `N8N_WEBHOOK_AUTH_TOKEN` y asigna la cabecera compartida en ambos nodos Webhook.

```bash
docker compose up --build
```

> Compose levanta únicamente el backend. PostgreSQL se conecta a Aiven. n8n solo es necesario al usar indexación/RAG; si corre en Docker, el backend usa la red externa `automatizacion-n8n_default`. El proyecto no levanta Aiven, Qdrant, n8n ni el frontend.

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
| `TRUST_PROXY_HOPS` | No | `0` local, `1` Render | Saltos proxy confiables para IP/rate limit |
| `LOG_LEVEL` | No | `info` | Nivel de logs |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Orígenes permitidos (coma) |
| `DATABASE_URL` | **Sí** | URI del servicio Aiven con `?sslmode=require` | Conexión PostgreSQL mediante TLS |
| `N8N_WEBHOOK_RAG_URL` | No | Vacía hasta usar n8n | Flujo 2; RAG responde 502 si no se configura |
| `N8N_WEBHOOK_INDEX_URL` | No | Vacía hasta usar n8n | Flujo 1; indexación queda fallida si no se configura |
| `N8N_WEBHOOK_AUTH_TOKEN` | Sí, si se configura una URL de webhook | Secreto aleatorio de al menos 32 caracteres | Cabecera compartida que autentica las llamadas backend → n8n |
| `N8N_TIMEOUT_MS` | No | `30000` | Timeout de n8n |
| `RAG_SIMILARITY_THRESHOLD` | No | `0.68` | Umbral calibrado |
| `RAG_TOP_K` | No | `5` | Máximo de fuentes (3–5) |
| `JWT_SECRET` | **Sí** | Valor aleatorio (mínimo 32 caracteres) | Firma HS256 de los tokens |
| `JWT_EXPIRES_IN` | No | `8h` | Vigencia del token (`15m`, `8h`, `7d`) |
| `BCRYPT_ROUNDS` | No | `10` | Costo de bcrypt (8–15) |
| `DB_POOL_MAX` | No | `10` | Conexiones máximas del pool |
| `INTERNAL_API_TOKEN` | **Sí** | Valor aleatorio (mínimo 32 caracteres) | Token del endpoint interno de n8n |

> [!CAUTION]
> `.env` está en `.gitignore`. El repositorio solo contiene `.env.example` sin credenciales. Nunca se versionan URI de base de datos, contraseñas ni tokens.

---

### Despliegue con Aiven

El backend usa PostgreSQL remoto de Aiven tanto desde local como desde Render. Copia el URI del servicio Aiven a `DATABASE_URL` en el `.env` local y conserva `?sslmode=require`; Postgres.js aplica TLS. Configura el mismo URI en Render como secreto. Cada persona que clone el repo debe proporcionar su propio URI y credenciales de Aiven. El `.env` no se versiona.

### Despliegue del backend en Render

El archivo `render.yaml` define un Web Service Docker para el backend. Al crear el Blueprint, proporciona en Render `DATABASE_URL` (URI Aiven con TLS) y `CORS_ORIGIN` (origen del frontend desplegado). Render genera `JWT_SECRET`, `INTERNAL_API_TOKEN` y `N8N_WEBHOOK_AUTH_TOKEN`. n8n sigue siendo opcional para el resto de la API.

Para conectar n8n, configura los dos webhooks como URLs públicas en Render y en cada nodo **Webhook** de n8n selecciona una credencial **HTTP Header Auth**. El nombre de cabecera debe ser `x-n8n-webhook-token` y su valor debe coincidir con `N8N_WEBHOOK_AUTH_TOKEN` de Render. Edita los flujos que ya importaste o vuelve a importar los JSON actualizados de `src/nexsupport_n8n_workflows/`. En n8n configura también `NEXSUPPORT_API_BASE_URL` y el mismo `INTERNAL_API_TOKEN` de Render. El n8n local de tu PC no es accesible desde Render; ambos servicios deben tener URLs públicas y alcanzables. En Aiven, permite la salida del servicio Render en la lista de IPs del servicio (o configura egress estático); no abras el acceso a cualquier IP.

El contenedor ejecuta `db:migrate` antes de iniciar la API y expone `/api/health` como chequeo de disponibilidad. En una base vacía, configura primero el URI de Aiven en el `.env` local y crea el administrador desde un equipo confiable:

```bash
read -r -p "Admin name: " ADMIN_BOOTSTRAP_NAME
read -r -p "Admin email: " ADMIN_BOOTSTRAP_EMAIL
read -r -s -p "Admin password: " ADMIN_BOOTSTRAP_PASSWORD; printf '\n'
export ADMIN_BOOTSTRAP_NAME ADMIN_BOOTSTRAP_EMAIL ADMIN_BOOTSTRAP_PASSWORD
npm run db:bootstrap-admin
unset ADMIN_BOOTSTRAP_NAME ADMIN_BOOTSTRAP_EMAIL ADMIN_BOOTSTRAP_PASSWORD
```

El script exige una contraseña de al menos 16 caracteres, crea el administrador solo si todavía no existe uno y no guarda la contraseña en el repositorio. No ejecutes `db:seed` en producción: contiene cuentas de demostración y se bloquea cuando `NODE_ENV=production`.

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
| **BE-DOC** | Documentación y Git | READMEs, contratos, ADRs, decisiones de implementación | `docs/`, `README.md` |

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

Salvo `GET /api/health`, `POST /api/auth/login`, `GET /api/auth/areas`, `POST /api/auth/register`, `/api/docs` y `/api/internal/*`, todos los endpoints exigen `Authorization: Bearer <token>`.

| Método | Ruta | Requerimiento | Descripción |
|---|---|---|---|
| `GET` | `/api/health` | — | Estado de API y PostgreSQL |
| `POST` | `/api/auth/login` | — | Validar correo/contraseña bcrypt y emitir JWT |
| `GET` | `/api/auth/areas` | — | Listar áreas activas disponibles para registro |
| `POST` | `/api/auth/register` | — | Crear una cuenta `USUARIO` y emitir JWT |
| `GET` | `/api/auth/me` | — | Perfil del usuario autenticado |
| `POST` | `/api/incidentes` | RF01 | Crear incidente (por defecto a nombre del token) |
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
| `POST` | `/api/respuestas/:id/calificaciones` | RF08 | Calificar 1–5; UPSERT por `usuario_id` + `respuesta_id` |
| `GET` | `/api/analitica/resumen` | RF06 | KPI-01/02/03 |
| `GET` | `/api/analitica/tendencia-semanal` | RF06 | KPI-04 |
| `GET` | `/api/analitica/por-categoria` | RF06 | KPI-05 |
| `GET` | `/api/analitica/rag` | RF06 | KPI-06 |
| `GET` | `/api/analitica/calificaciones` | RF06 | KPI-07 |
| `GET` | `/api/analitica/dashboard` | RF06, RF07 | Todos los KPI en una respuesta |
| `POST` | `/api/categorias` | — | Crear categoría (solo `ADMINISTRADOR`) |
| `GET` | `/api/categorias` | — | Listar categorías |
| `GET` | `/api/categorias/:id` | — | Detalle de categoría |
| `POST` | `/api/usuarios` | — | Crear usuario con bcrypt (solo `ADMINISTRADOR`) |
| `GET` | `/api/usuarios` | — | Listar usuarios (solo `ADMINISTRADOR`) |
| `GET` | `/api/usuarios/:id` | — | Detalle de usuario (solo `ADMINISTRADOR`) |
| `POST` | `/api/areas` | — | Crear área (solo `ADMINISTRADOR`) |
| `GET` | `/api/areas` | — | Listar áreas |
| `GET` | `/api/internal/articulos-elegibles` | RF03 | Artículos `activo && verificado` para n8n (token interno) |

Contratos detallados, ejemplos y códigos de error: [docs/api-contract.md](docs/api-contract.md).

### Usuarios, áreas y calificaciones

- **Autenticación (JWT + bcrypt):** `POST /api/auth/login` valida `correo` y
  `password` contra `usuarios.password_hash` con bcrypt y emite un JWT HS256.
  El middleware `requireAuth` comprueba la firma, la expiración y que el usuario y
  su área sigan activos. `JWT_SECRET` es obligatorio.
- **Registro público limitado:** `GET /api/auth/areas` expone solo el id y nombre
  de las áreas activas. `POST /api/auth/register` crea cuentas con rol `USUARIO`
  y área activa seleccionada, y devuelve una sesión. Se limita a cinco intentos
  por IP y hora; la contraseña se valida y almacena con bcrypt.
- **Credenciales sintéticas del seed:** todos los usuarios usan la contraseña
  `NextSupport#2026`. Ejemplos: `ana.morales@example.com` (`ADMINISTRADOR`) y
  `maria.gomez@example.com` (`USUARIO`). No usar en producción.
- **Identidad:** si el body omite `usuarioId`/`autorId`, se usa el usuario del token.
  Un `USUARIO` no puede indicar otro id; un `ADMINISTRADOR` sí.
- **Roles:** la gestión de usuarios y la creación de áreas/categorías exigen rol
  `ADMINISTRADOR`. El resto de operaciones requiere solo un token válido.
- **Áreas:** tabla propia `areas` (`id`, `nombre`, `descripcion`, `activo`).
  `usuarios.area_id` es una clave foránea; la API devuelve `area: { id, nombre }`.
- **Calificaciones:** `UNIQUE (usuario_id, respuesta_id)` permite una calificación
  por usuario y respuesta. El servicio hace `UPSERT`: si el mismo usuario vuelve a
  calificar, actualiza `puntuacion`, `comentario` y `fecha`.
- **Autor de artículos y usuario de consultas:** son `NOT NULL` en el esquema. La
  API los toma del token autenticado; si se envían `autorId`/`usuarioId`, solo un
  administrador puede indicar un usuario distinto.
- **Estado:** el esquema de referencia y sus nueve entidades están en
  [docs/base-de-datos/README.md](docs/base-de-datos/README.md).

---

## 7. Flujo de una consulta RAG

```text
Frontend
  │  POST /api/asistente/consultar { incidenteId, descripcion }
  ▼
Express + express-validator (descripción no vacía)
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
3. **Validación:** toda entrada pasa por `express-validator` en `src/schemas/` y por el middleware `validate`. No se confía en el frontend.
4. **Errores:** `AppError` con `statusCode` y `code` estable. El handler central traduce errores de PostgreSQL y de validación.
5. **Respuesta exitosa:** `{ "data": ... }`; listas añaden `paginacion`.
6. **Respuesta de error:** `{ "error": { "code", "message", "details"? } }`.
7. **Fechas:** ISO-8601 en JSON; `TIMESTAMPTZ` en PostgreSQL para guardar instantes independientes de la zona local.
8. **Nombres:** tablas y columnas en `snake_case`; campos de API en `camelCase`.
9. **Secretos:** solo por variables de entorno; nunca en logs ni en respuestas.
10. **Commits:** Conventional Commits (`feat(backend): ...`, `fix(rag): ...`, `test(api): ...`).

---

## 9. Calidad y evidencias mínimas

- [x] `npm test` en verde (40 pruebas unitarias y HTTP).
- [x] `npm run lint` sin errores.
- [x] Swagger responde en `/api/docs` y documenta todos los endpoints.
- [x] Colección Postman con las 10 pruebas funcionales en `docs/postman/`.
- [x] Evidencia de las pruebas #6, #7, #8 y #10 en `docs/evidencias/`.
- [x] Cero secretos en el repositorio (solo `.env.example`).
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
| [docs/base-de-datos/README.md](docs/base-de-datos/README.md) | Modelo objetivo de nueve tablas, columnas, restricciones y relaciones. |

## Conexion con n8n en el stack Docker externo

El backend y n8n se ejecutan en proyectos Docker Compose distintos. El `docker-compose.yml` del backend conecta su contenedor a `automatizacion-n8n_default`; n8n accede al backend por `http://next-support-backend:3000/api`. n8n y su worker necesitan estas variables para los workflows. `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` habilita las expresiones `$env` que usan los flujos; por eso solo usuarios de confianza deben poder editar workflows:

- `NEXSUPPORT_API_BASE_URL=http://next-support-backend:3000/api`
- `NEXSUPPORT_INTERNAL_API_TOKEN`: el mismo valor de `INTERNAL_API_TOKEN` del `.env` del backend.
- `QDRANT_URL`, `QDRANT_API_KEY`: configuracion usada por las llamadas HTTP de borrado/scroll del flujo de indexacion.

En el `.env` local del stack n8n, completa `QDRANT_URL` y, si corresponde, `QDRANT_API_KEY` con los mismos datos de tu instancia y credencial Qdrant de n8n. Esas variables se deben exponer tanto al contenedor n8n como al worker.

Con Qdrant y los dos workflows configurados y activos en n8n, inicia o recrea el backend con `docker compose up -d --build backend`. Para indexar los articulos elegibles desde la API, inicia sesion para obtener un JWT y envia `POST /api/articulos/reindexar` con `{"motivo":"manual"}` y la cabecera `Authorization: Bearer <JWT>`. Los articulos deben estar activos y verificados. El flujo RAG se invoca desde `POST /api/asistente/consultar`.
