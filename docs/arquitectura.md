# Arquitectura del backend Node.js

Documento de decisiones y flujos del backend. Responde a tres preguntas: **cómo se organiza**, **cómo viaja una petición** y **por qué se eligió este stack**.

---

## 1. Contexto y fronteras

```text
┌─────────────────────┐        HTTP /api/*        ┌──────────────────────────────┐
│ Frontend HTML/CSS/JS│ ────────────────────────► │ Backend Node.js + Express    │
└─────────────────────┘                           │ (este repositorio)  │
                                                  └───────┬───────────┬──────────┘
                                                          │           │
                                              Prisma/SQL  │           │  HTTP webhooks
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
| Persistencia | `src/config/prisma.js` + Prisma | Consultas y escrituras | Validar reglas de negocio |
| Cliente externo | `src/clients/` | Timeout, serialización y errores de n8n | Decidir estados de negocio |
| Transversal | `src/middlewares/`, `src/errors/`, `src/utils/` | Errores, async, hashes, constantes | Lógica de un área específica |

### Regla de dependencia

```text
routes → controllers → services → prisma / clients
                  ↘ schemas (validación de entrada)
                  ↘ errors / utils / constants
```

Nunca al revés. Un servicio no importa un controlador; un esquema no importa Prisma.

---

## 3. Ciclo de vida de una petición

```text
1. Express recibe la petición.
2. helmet + cors + express.json.
3. morgan registra método, ruta, status y duración.
4. Router selecciona el endpoint.
5. validate(schema) normaliza y valida; si falla → 400 VALIDACION_FALLIDA (o 400 DESCRIPCION_VACIA en la consulta RAG).
6. asyncHandler ejecuta el controlador y captura errores async.
7. El controlador llama al servicio.
8. El servicio aplica reglas y usa Prisma / n8n.
9. El controlador responde { data } con el status correcto.
10. Si algo falla, errorHandler traduce AppError/Prisma/Zod a JSON estable.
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
Zod: descripcion.trim().min(1)  ── si falla ──► 400 DESCRIPCION_VACIA (no se llama a n8n)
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
| **Decisión** | Implementar el backend con Node.js 20 + Express 4 en ESM. |
| **Alternativas** | Spring Boot: descartado por introducir un segundo lenguaje y más configuración. Fastify: descartado por menor familiaridad del equipo y menos ejemplos para la evaluación. NestJS: descartado por sobreestructura para el alcance. |
| **Consecuencias** | Un solo lenguaje en todo el proyecto; arranque rápido; el equipo debe cuidar la organización por capas para no convertir los controladores en "todo el backend". |
| **Mitigación** | Estructura de carpetas estricta, validación Zod y pruebas unitarias de servicios. |

### ADR-02 — Prisma como ORM y SQL nativo para analítica

| Campo | Detalle |
|---|---|
| **Contexto** | Se necesita un modelo relacional claro, migraciones versionadas y consultas analíticas con `DATE_TRUNC`, `FILTER` y `AVG`. |
| **Decisión** | Usar Prisma para el modelo, migraciones y CRUD; usar `$queryRaw` + `Prisma.sql` para los KPI. |
| **Alternativas** | `pg` puro: más control pero más boilerplate. Knex: intermedio, pero sin cliente tipado. |
| **Consecuencias** | El esquema queda documentado en `schema.prisma`; las consultas analíticas siguen siendo SQL legible y verificable. |
| **Riesgo** | Prisma no expresa `CHECK`; se añaden en la migración SQL (ver `prisma/migrations/.../migration.sql`). |

### ADR-03 — Zod para validación

| Campo | Detalle |
|---|---|
| **Contexto** | Toda entrada debe rechazarse antes de tocar la BD o n8n. |
| **Decisión** | Esquemas Zod en `src/schemas/` y middleware `validate`. |
| **Consecuencias** | Las reglas son código ejecutable y testeable; los mensajes de error son consistentes. |
| **Riesgo** | Duplicación entre Zod y los tipos de OpenAPI; se mitiga manteniendo ambos en el mismo PR. |

### ADR-04 — `fetch` nativo en lugar de axios

| Campo | Detalle |
|---|---|
| **Contexto** | Node 20 ya incluye `fetch`; solo se necesita POST JSON con timeout. |
| **Decisión** | `fetch` + `AbortController` en `src/clients/n8n.client.js`. |
| **Consecuencias** | Cero dependencias extra; control explícito de timeout y errores. |
| **Riesgo** | Hay que traducir manualmente los errores de red a `AppError`; está cubierto en el cliente. |

### ADR-05 — Arquitectura por capas

| Campo | Detalle |
|---|---|
| **Contexto** | El proyecto se evalúa por claridad, trazabilidad y separación de responsabilidades. |
| **Decisión** | Router → controller → service → Prisma/cliente. |
| **Consecuencias** | Cada regla de negocio se puede probar sin HTTP; los controladores quedan triviales. |
| **Riesgo** | Más archivos; se compensa con nombres predecibles y documentación de áreas. |

### ADR-06 — Sin autenticación en el MVP

| Campo | Detalle |
|---|---|
| **Contexto** | Los requerimientos evaluados son RF01–RF08 y las 10 pruebas; no se exige login. |
| **Decisión** | No implementar autenticación en esta entrega; dejar `CORS_ORIGIN` restringido y el backend como único punto de entrada. |
| **Consecuencias** | Menos alcance y menos riesgo de bloqueo; el sistema no debe exponerse a Internet sin autenticación. |
| **Trabajo futuro** | JWT + roles (técnico, supervisor, administrador) y rate limiting. |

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
| Cabeceras HTTP | `helmet` | ✅ |
| CORS restringido | `CORS_ORIGIN` (lista separada por coma) | ✅ |
| Límite de payload | `express.json({ limit: '1mb' })` | ✅ |
| Validación de entrada | Zod en body/query/params | ✅ |
| Inyección SQL | Prisma parametriza; analítica usa `Prisma.sql` | ✅ |
| Secretos | `dotenv` + `.env` ignorado; `.env.example` ficticio | ✅ |
| Stack traces | Solo en `development` | ✅ |
| Autenticación | No incluida en el MVP | ⏳ Futuro |
| Rate limiting | No incluido en el MVP | ⏳ Futuro |
| HTTPS | Responsabilidad del proxy/despliegue | ⏳ Infra |

---

## 7. Observabilidad

- **Logs HTTP:** `morgan` con formato `dev` en desarrollo y `combined` en producción.
- **Logs de error:** `errorHandler` registra `code`, `message` y `stack` solo para 5xx.
- **Healthcheck:** `/api/health` consulta `SELECT 1`; sirve para Docker y para el monitoreo.
- **Auditoría de IA:** cada intento queda en `consultas_ia` con su estado, incluso los fallos.
- **Trabajo futuro:** correlation id por request, logs estructurados (pino) y métricas de latencia por endpoint.

---

## 8. Rendimiento

| Medida | Implementación |
|---|---|
| Paginación obligatoria | `page`/`limit`, máximo 100 |
| Índices | Fechas/categoría/prioridad/estado, estado/fecha de resolución, activo/verificado |
| Dashboard | `/api/analitica/dashboard` ejecuta los KPI en paralelo con `Promise.all` |
| Pool de conexiones | Prisma reutiliza un pool; singleton en desarrollo |
| Evitar N+1 | `include` explícito solo donde se necesita (detalle e historial) |
| Reindexación | Hash para omitir embeddings sin cambios |

---

## 9. Despliegue

```text
Docker Compose
├── db        PostgreSQL 16 + volumen + healthcheck
├── backend   Node 20 + Prisma migrate deploy + /api/health
├── n8n       Flujos 1 y 2 (red interna)
├── qdrant    Vectores (red interna)
└── frontend  Nginx/estático con proxy /api → backend:3000
```

- El backend escucha en `0.0.0.0:3000` dentro del contenedor.
- Las URLs internas usan nombres de servicio (`http://n8n:5678`, `http://db:5432`), nunca `localhost`.
- Las migraciones se aplican al arrancar (`prisma migrate deploy`); el seed se ejecuta manualmente.
- El frontend no recibe ninguna variable de n8n, Qdrant ni Gemini.

---

## 10. Deuda técnica aceptada para el MVP

1. Sin autenticación ni roles.
2. Sin rate limiting.
3. Sin cola de reintentos para indexación (se resuelve con reejecución manual del Flujo 1).
4. Sin métricas Prometheus/OpenTelemetry.
5. Sin pruebas de carga.

Estas deudas están fuera del alcance de RF01–RF08 y se documentan para que la defensa del proyecto sea honesta.
