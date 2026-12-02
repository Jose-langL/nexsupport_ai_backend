# Arquitectura del backend Node.js

Documento de decisiones y flujos del backend. Responde a tres preguntas: **cómo se organiza**, **cómo viaja una petición** y **por qué se eligió este stack**.

> **Stack definido:** acceso a PostgreSQL mediante `postgres` (Postgres.js) y SQL parametrizado. No se usará Prisma ni otro ORM. El diagnóstico de `docs/02-brechas.md` conserva referencias a Prisma como evidencia histórica de la auditoría del 29/11/2026.

---

## 1. Contexto y fronteras

```text
┌─────────────────────┐        HTTP /api/*        ┌──────────────────────────────┐
│ Frontend HTML/CSS/JS│ ────────────────────────► │ Backend Node.js + Express    │
└─────────────────────┘                           │ (este repositorio)  │
                                                  └───────┬───────────┬──────────┘
                                                          │           │
                                             postgres/SQL │           │  HTTP webhooks
                                                          ▼           ▼
                                                  ┌────────────┐  ┌──────────────┐
                                                  │ PostgreSQL │  │ n8n Flujos 1 │
                                                  │ (verdad)   │  │ y 2          │
                                                  └────────────┘  └──────┬───────┘
                                                                         │
                                                              ┌──────────┴──────────┐
                                                              ▼                     ▼
                                                        ┌──────────┐        ┌─────────────┐
                                                        │ Qdrant   │        │ Gemini API  │
                                                        └──────────┘        └─────────────┘
```

**Reglas de frontera**

1. El navegador solo conoce `/api/*` y nunca recibe URLs de n8n, Qdrant o Gemini.
2. El backend es el único que escribe en PostgreSQL y el único que llama a n8n.
3. n8n puede leer la BD para indexar, pero la validación final de fuentes la hace el backend.
4. Los secretos viven en variables de entorno del backend y de n8n, nunca en el frontend ni en Git.

---

## 2. Capas y responsabilidades

| Capa | Carpeta | Responsabilidad | No debe hacer |
|---|---|---|---|
| Entrada HTTP | `src/routes/` | Declarar método, ruta y middlewares | Reglas de negocio |
| Validación | `src/schemas/` | Normalizar y validar body/query/params | Consultar la BD |
| Controlador | `src/controllers/` | Traducir HTTP ↔ servicio y elegir status | SQL ni cálculos de negocio |
| Servicio | `src/services/` | Reglas de negocio, transacciones, estados | Conocer `req`/`res` |
| Persistencia | `src/config/db.js` + `postgres` | Consultas SQL parametrizadas y transacciones | Validar reglas de negocio |
| Cliente externo | `src/clients/` | Timeout, serialización y errores de n8n | Decidir estados de negocio |
| Transversal | `src/middlewares/`, `src/errors/`, `src/utils/` | Errores, async, hashes, constantes | Lógica de un área específica |

### Regla de dependencia

```text
routes → controllers → services → db (postgres) / clients
                  ↘ schemas (validación de entrada)
                  ↘ errors / utils / constants
```

Nunca al revés. Un servicio no importa un controlador; los valores SQL se pasan como parámetros y no se concatenan en consultas.

---

## 3. Ciclo de vida de una petición

```text
1. Express recibe la petición.
2. securityHeaders + cors + express.json.
3. requestLogger registra método, ruta, status, duración y `x-request-id`.
4. Router selecciona el endpoint.
5. validate(schema) normaliza y valida; si falla → 400 VALIDACION_FALLIDA (o 400 DESCRIPCION_VACIA en la consulta RAG).
6. asyncHandler ejecuta el controlador y captura errores async.
7. El controlador llama al servicio.
8. El servicio aplica reglas y usa `postgres` / n8n.
9. El controlador responde { data } con el status correcto.
10. Si algo falla, errorHandler traduce AppError/errores SQL/errores de validación a JSON estable.
```

### Formato de respuesta

```json
{ "data": { } }
```

```json
{ "data": [ ], "paginacion": { "page": 1, "limit": 20, "total": 40, "totalPaginas": 2 } }
```

```json
{ "error": { "code": "DESCRIPCION_VACIA", "message": "La descripcion no puede estar vacia." } }
```

---

## 4. Flujo RAG detallado

```text
Cliente
  │ POST /api/asistente/consultar
  ▼
express-validator: descripcion no vacía  ── si falla ──► 400 DESCRIPCION_VACIA (no se llama a n8n)
  ▼
Servicio
  │ 1. verifica incidente (404 si no existe)
  │ 2. INSERT consultas_ia (PENDIENTE)
  │ 3. POST N8N_WEBHOOK_RAG_URL
  ▼
n8n Flujo 2
  │ a. guardia de descripción vacía
  │ b. Gemini embedContent (RETRIEVAL_QUERY)
  │ c. Qdrant search (topK, score_threshold)
  │ d. Gemini generateContent con prompt estricto
  ▼
Servicio
  │ 4. filtrarFuentesValidas:
  │    - deduplica por articuloId
  │    - descarta similitud < RAG_SIMILARITY_THRESHOLD
  │    - SELECT articulos WHERE id IN (...) AND activo AND verificado
  │    - ordena y recorta a RAG_TOP_K
  │
  ├── sin fuentes ──► UPDATE consultas_ia = SIN_RESULTADOS
  │                   respuesta: { estado: "SIN_RESULTADOS", fuentes: [] }
  │
  └── con fuentes ──► INSERT respuestas_ia
                      INSERT fuentes_respuesta (similitud)
                      UPDATE consultas_ia = RESPONDIDA
                      respuesta: { estado: "RESPONDIDA", pasos, fuentes }
```

**Fallo externo:** cualquier error de red, timeout, respuesta con formato inválido o `estado: "ERROR"` de n8n se traduce a `ConsultaIA = ERROR` y a `502`/`504` para el cliente. El proceso nunca se cae por un fallo de n8n.

---

## 5. Decisiones de arquitectura (ADRs)

### ADR-01 — Node.js + Express en lugar de Java/Spring Boot

| Campo | Detalle |
|---|---|
| **Contexto** | El frontend es HTML/CSS/JS; el equipo maneja JavaScript; el plazo es corto y el backend es de tamaño medio. |
| **Decisión** | Implementar el backend con Node.js 24 + Express 4 en ESM. |
| **Alternativas** | Spring Boot: descartado por introducir un segundo lenguaje y más configuración. Fastify: descartado por menor familiaridad del equipo y menos ejemplos para la evaluación. NestJS: descartado por sobreestructura para el alcance. |
| **Consecuencias** | Un solo lenguaje en todo el proyecto; arranque rápido; el equipo debe cuidar la organización por capas para no convertir los controladores en "todo el backend". |
| **Mitigación** | Estructura de carpetas estricta, validación con `express-validator` y pruebas unitarias de servicios. |

### ADR-02 — Driver `postgres` y SQL parametrizado

| Campo | Detalle |
|---|---|
| **Contexto** | Se necesita acceso directo a PostgreSQL, SQL verificable para CRUD y analítica, y restricciones relacionales aplicadas por la base de datos. |
| **Decisión** | Usar el paquete npm `postgres` (Postgres.js) como driver; instalar con `npm install postgres`. Las operaciones usan SQL parametrizado. No se usará Prisma ni otro ORM. |
| **Migraciones** | Mantener DDL, índices, claves foráneas y restricciones `CHECK` en archivos SQL versionados; los scripts de migración y seed se implementan en el backend. |
| **Consecuencias** | El esquema queda expresado en SQL y las consultas con `DATE_TRUNC`, `FILTER` y `AVG` se ejecutan directamente en PostgreSQL. |
| **Riesgo** | El equipo mantiene las consultas y migraciones SQL; las pruebas deben cubrir consultas, transacciones y errores de integridad. |

### ADR-03 — `express-validator` para validación

| Campo | Detalle |
|---|---|
| **Contexto** | Toda entrada debe rechazarse antes de tocar la BD o n8n. |
| **Decisión** | Cadenas de `express-validator` en `src/schemas/` y middleware `validate`, que además rechaza campos no declarados y expone solo `req.validated`. |
| **Consecuencias** | Las reglas son código ejecutable y testeable; los mensajes de error son consistentes y por campo. |
| **Riesgo** | Duplicación entre las reglas de validación y los tipos de OpenAPI; se mitiga manteniendo ambos en el mismo PR. |

### ADR-04 — `fetch` nativo en lugar de axios

| Campo | Detalle |
|---|---|
| **Contexto** | Node.js incluye `fetch`; solo se necesita POST JSON con timeout. |
| **Decisión** | `fetch` + `AbortController` en `src/clients/n8n.client.js`. |
| **Consecuencias** | Cero dependencias extra; control explícito de timeout y errores. |
| **Riesgo** | Hay que traducir manualmente los errores de red a `AppError`; está cubierto en el cliente. |

### ADR-05 — Arquitectura por capas

| Campo | Detalle |
|---|---|
| **Contexto** | El proyecto se evalúa por claridad, trazabilidad y separación de responsabilidades. |
| **Decisión** | Router → controller → service → `postgres`/cliente externo. |
| **Consecuencias** | Cada regla de negocio se puede probar sin HTTP; los controladores quedan triviales. |
| **Riesgo** | Más archivos; se compensa con nombres predecibles y documentación de áreas. |

### ADR-06 — Autenticación JWT añadida al backend

| Campo | Detalle |
|---|---|
| **Contexto** | Los requerimientos evaluados son RF01–RF08 y las 10 pruebas; no se exige login. |
| **Decisión** | El backend autentica usuarios con JWT HS256 y bcrypt. Las rutas protegidas requieren Bearer; las rutas internas de n8n requieren `x-internal-token`. |
| **Consecuencias** | Se requiere configurar `JWT_SECRET` e `INTERNAL_API_TOKEN`; cuentas y áreas inactivas no pueden iniciar sesión. |
| **Trabajo futuro** | Mantener roles sincronizados con los permisos del frontend y rotar secretos de despliegue. |

### ADR-07 — Envoltorio `{ data }` / `{ error }`

| Campo | Detalle |
|---|---|
| **Contexto** | El frontend necesita distinguir éxito de error sin inspeccionar el status en cada caso. |
| **Decisión** | Éxito siempre `{ data }`; error siempre `{ error: { code, message, details? } }`. |
| **Consecuencias** | `api.js` del frontend puede tener un único manejador; los códigos son estables para pruebas. |

---

## 6. Seguridad

| Control | Implementación | Estado |
|---|---|---|
| Cabeceras HTTP | Middleware propio `securityHeaders` | ✅ |
| CORS restringido | `CORS_ORIGIN` (lista separada por coma) | ✅ |
| Límite de payload | `express.json({ limit: '1mb' })` | ✅ |
| Validación de entrada | `express-validator` en body/query/params | ✅ |
| Inyección SQL | Consultas parametrizadas del driver `postgres`; no concatenar entradas | ✅ |
| Secretos | `dotenv` + `.env` ignorado; `.env.example` ficticio | ✅ |
| Stack traces | Solo en `development` | ✅ |
| Autenticación | JWT Bearer + bcrypt; token interno para n8n | ✅ |
| Rate limiting | `express-rate-limit`: 120 peticiones/minuto por IP | ✅ |
| HTTPS | Responsabilidad del proxy/despliegue | ⏳ Infra |

---

## 7. Observabilidad

- **Logs HTTP:** middleware propio `requestLogger` con nivel según status, duración y `x-request-id` por petición.
- **Logs de error:** `errorHandler` registra `code`, `message` y `stack` solo para 5xx.
- **Healthcheck:** `/api/health` consulta `SELECT 1`; sirve para Docker y para el monitoreo.
- **Auditoría de IA:** cada intento queda en `consultas_ia` con su estado, incluso los fallos.
- **Trabajo futuro:** logs estructurados (pino) y métricas de latencia por endpoint.

---

## 8. Rendimiento

| Medida | Implementación |
|---|---|
| Paginación obligatoria | `page`/`limit`, máximo 100 |
| Índices | Fechas/categoría/prioridad/estado, estado/fecha de resolución, activo/verificado |
| Dashboard | `/api/analitica/dashboard` ejecuta los KPI en paralelo con `Promise.all` |
| Pool de conexiones | Instancia singleton de `postgres` con límites configurados por entorno |
| Evitar N+1 | Consultas SQL con `JOIN` explícitos solo donde se necesitan (detalle e historial) |
| Reindexación | Hash para omitir embeddings sin cambios |

---

## 9. Despliegue

```text
Docker Compose
├── db        PostgreSQL 16 + volumen + healthcheck
├── backend   Node 24 + migraciones SQL + /api/health
├── n8n       Flujos 1 y 2 (red interna)
├── qdrant    Vectores (red interna)
└── frontend  Nginx/estático con proxy /api → backend:3000
```

- El backend escucha en `0.0.0.0:3000` dentro del contenedor.
- Las URLs internas usan nombres de servicio (`http://n8n:5678`, `http://db:5432`), nunca `localhost`.
- Las migraciones SQL se aplican mediante el script del backend; el seed se ejecuta manualmente.
- El frontend no recibe ninguna variable de n8n, Qdrant ni Gemini.

---

## 10. Deuda técnica aceptada para el MVP

1. Revisar periódicamente la matriz de permisos por rol y el acceso a recursos.
2. Sin límites diferenciados por rol de usuario; existe un límite global y otro específico para login.
3. Sin cola de reintentos para indexación (se resuelve con reejecución manual del Flujo 1).
4. Sin métricas Prometheus/OpenTelemetry.
5. Sin pruebas de carga.

Estas deudas están fuera del alcance de RF01–RF08 y se documentan para que la defensa del proyecto sea honesta.
