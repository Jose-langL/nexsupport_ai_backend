# Reglas de negocio del backend

Estas reglas no son recomendaciones: son criterios que el backend hace cumplir en código y, cuando aplica, también en la base de datos. Cada regla indica dónde se implementa, qué error produce y qué prueba la evidencia.

---

## 1. Tabla resumen

| ID | Regla | Capa que la aplica | Error / efecto | Prueba |
|---|---|---|---|---|
| **RN-01** | Una descripción vacía o con solo espacios no ejecuta el flujo inteligente. | Validación + servicio | `400 DESCRIPCION_VACIA`; no se crea `ConsultaIA` ni se llama a n8n | #7 |
| **RN-02** | Solo artículos `activo = true AND verificado = true` pueden ser fuentes. | Servicio + PostgreSQL | La fuente se descarta; si no queda ninguna → `SIN_RESULTADOS` | #6 |
| **RN-03** | Toda consulta IA tiene un estado auditable. | Servicio + PostgreSQL | `PENDIENTE → RESPONDIDA / SIN_RESULTADOS / ERROR` | #8 |
| **RN-04** | El umbral y el `topK` son parámetros configurables y se aplican dos veces. | Servicio + n8n | Fuentes bajo el umbral se descartan; máximo `RAG_TOP_K` | #1, #2 |
| **RN-05** | `fecha_resolucion` no puede ser anterior a `fecha_creacion`. | Servicio + `CHECK` | `400` o violación de constraint | #4 |
| **RN-06** | La indexación es idempotente por `articulo_id` + `contenido_hash`. | Servicio + n8n | Reindexar no duplica puntos ni consume cuota innecesaria | Idempotencia |
| **RN-07** | La calificación es un entero de 1 a 5 y cada usuario tiene una calificación por respuesta. | Validación + PostgreSQL + servicio | `400 VALIDACION_FALLIDA`; repetir la calificación actualiza la fila | #10 |
| **RN-08** | El backend nunca expone entidades crudas ni secretos. | Servicios + `env.js` | Solo DTOs; `.env` fuera de Git | Auditoría |
| **RN-09** | Los fallos de n8n/Gemini se manejan sin tumbar el servidor. | Cliente + servicio | `502`/`504` y `ConsultaIA = ERROR` | #8 |
| **RN-10** | PostgreSQL es la fuente de verdad, no Qdrant. | Servicio | Toda fuente se revalida contra la BD | #6 |
| **RN-11** | Las listas siempre están paginadas y acotadas. | Validación | `limit` máximo 100 | #4 |
| **RN-12** | Desactivar un artículo lo saca de RAG de inmediato. | Servicio | `elegibleRag = false` y sincronización con Flujo 1 | #6 |

---

## 2. Detalle de cada regla

### RN-01 — Descripción vacía

**Regla:** si `descripcion` es `null`, `""` o solo espacios, el backend responde `400` antes de crear `ConsultaIA`, antes de llamar a n8n y antes de consumir cuota de Gemini.

**Implementación:**

```js
// src/schemas/asistente.schema.js
descripcion: z.string().trim().min(1, 'La descripcion no puede estar vacia.')

// src/services/asistente.service.js
const pregunta = textoLimpio(descripcion);
if (!pregunta) throw AppError.badRequest('DESCRIPCION_VACIA', '...');
```

**Verificación:** `POST /api/asistente/consultar` con `{"descripcion":"   "}` devuelve `400`; el historial de n8n no registra una ejecución nueva.

---

### RN-02 — Fuentes activas y verificadas

**Regla:** Qdrant puede devolver cualquier vector, pero el backend consulta PostgreSQL y solo conserva artículos que sigan `activo = true AND verificado = true`.

**Implementación:**

```js
// src/services/asistente.service.js
const articulos = await sql`
  SELECT id, titulo
  FROM articulos_conocimiento
  WHERE id IN ${sql(ids)}
    AND activo = true
    AND verificado = true
`;
```

**Verificación:** desactivar el artículo usado en la Prueba #1 con `PATCH /api/articulos/:id/estado { "activo": false }`; repetir la consulta y comprobar que ya no aparece.

---

### RN-03 — Ciclo de estados de `ConsultaIA`

```text
                 ┌──────────────────────────────┐
                 │  POST /asistente/consultar   │
                 └──────────────┬───────────────┘
                                ▼
                         ┌─────────────┐
                         │  PENDIENTE  │
                         └──┬───┬───┬──┘
             hay fuentes    │   │   │  error/timeout
                    ┌───────┘   │   └──────────────┐
                    ▼           │ sin fuentes       ▼
             ┌────────────┐     ▼             ┌─────────┐
             │ RESPONDIDA │ ┌───────────────┐ │  ERROR  │
             └────────────┘ │ SIN_RESULTADOS│ └─────────┘
                            └───────────────┘
```

| Estado | Cuándo | Se guarda `RespuestaIA` |
|---|---|---|
| `PENDIENTE` | Al crear la consulta, antes de n8n | No |
| `RESPONDIDA` | n8n devuelve fuentes válidas y texto | Sí, con `FuenteRespuesta` |
| `SIN_RESULTADOS` | No quedan fuentes válidas | No (nunca se inventa) |
| `ERROR` | n8n/Gemini caído, timeout, respuesta inválida | No |

**Verificación:** cada prueba #1, #3 y #8 deja una fila con el estado esperado en `consultas_ia`.

---

### RN-04 — Umbral y `topK`

**Regla:** la búsqueda semántica usa `RAG_SIMILARITY_THRESHOLD` (calibrado, por defecto `0.68`) y `RAG_TOP_K` (por defecto `5`). El backend vuelve a aplicar ambos aunque n8n ya los haya aplicado.

**Implementación:** `filtrarFuentesValidas` descarta `similitud < umbral`, ordena descendente y recorta a `topK`.

**Verificación:** la matriz de calibración (5 consultas con cobertura vs 5 sin cobertura) debe registrarse en la evidencia de la Etapa 4/T9; el endpoint nunca devuelve más de `topK` fuentes.

---

### RN-05 — Coherencia de fechas del incidente

**Regla:** `fecha_resolucion` es `NULL` mientras el incidente está abierto o en progreso; al pasar a `RESUELTO` o `CERRADO` se asigna; al reabrir se limpia. Además, la BD impone `fecha_resolucion >= fecha_creacion`.

**Implementación:** `actualizarEstadoIncidente` + `CHECK incidentes_fechas_check`.

**Verificación:** `PATCH` a `RESUELTO` llena la fecha; volver a `EN_PROGRESO` la deja en `NULL`; un `INSERT` manual inválido falla.

---

### RN-06 — Indexación idempotente

**Regla:** el `id` del punto en Qdrant es el `articulo_id`; el `contenido_hash` permite omitir la llamada a Gemini si el texto no cambió.

**Implementación backend:** `hashArticulo` calcula SHA-256 de `titulo|problema|sintomas|causa|solucion` al crear o editar. Si un artículo elegible se crea o cambia, o si su elegibilidad cambia, el backend solicita la sincronización al Flujo 1 con `{ articuloId, motivo, elegible, contenidoHash }` y devuelve `reindexacion` (`solicitada`, `fallida` o `no_requerida`).

**Implementación n8n:** comparar el hash del payload con el almacenado antes de generar el embedding.

**Verificación:** ejecutar el Flujo 1 dos veces y comprobar que el conteo de puntos en Qdrant no cambia.

---

### RN-07 — Calificación 1–5

**Regla:** `puntuacion` debe ser un entero entre 1 y 5; el comentario es opcional y máximo 500 caracteres. PostgreSQL restringe a una fila por `(usuario_id, respuesta_id)`. Si la misma persona vuelve a calificar la respuesta, se actualizan `puntuacion`, `comentario` y `fecha`.

**Implementación:** `calificarRespuestaSchema`, `CHECK calificaciones_puntuacion_check` y `UNIQUE (usuario_id, respuesta_id)` en PostgreSQL; el servicio ejecuta un upsert.

**Verificación:** `0`, `6` y `4.5` devuelven `400`; `5` persiste y actualiza el KPI-07.

---

### RN-08 — Sin entidades crudas ni secretos

**Regla:** las respuestas usan DTOs explícitos; nunca se serializan directamente filas SQL ni sus relaciones. Ninguna respuesta incluye `DATABASE_URL`, `GEMINI_API_KEY`, URLs de n8n ni trazas en producción.

**Implementación:** funciones `mapIncidente`, `mapArticulo`; `errorHandler` oculta el stack si `NODE_ENV=production`.

**Verificación:** `grep -ri "GEMINI_API_KEY\|DATABASE_URL" src/` solo aparece en `config/env.js`; las respuestas de error no muestran stack en producción.

---

### RN-09 — Fallos externos controlados

**Regla:** si n8n no responde, tarda más de `N8N_TIMEOUT_MS` o devuelve error, el backend responde `502`/`504`, marca `ConsultaIA = ERROR` y sigue vivo.

**Implementación:** `n8n.client.js` con `AbortController`; `asistente.service.js` con `try/catch` y `marcarConsultaError`.

**Verificación:** apagar n8n y ejecutar una consulta; la API responde controladamente y la fila queda en `ERROR` (Prueba #8).

---

### RN-10 — PostgreSQL manda

**Regla:** aunque Qdrant devuelva un artículo, si no existe en PostgreSQL o no está activo/verificado, no se usa. Si Qdrant está desincronizado, la respuesta se corrige en el backend.

**Implementación:** `filtrarFuentesValidas` siempre consulta la BD antes de persistir.

**Verificación:** Prueba #6 (desactivar artículo) y comparación de `articulos_conocimiento` contra los IDs devueltos por Qdrant.

---

### RN-11 — Listas acotadas

**Regla:** toda lista tiene `page` y `limit`; `limit` no puede superar 100. Esto protege la BD y el dashboard.

**Implementación:** `paginacionSchema` en `common.schema.js`.

**Verificación:** `GET /api/incidentes?limit=1000` devuelve `400 VALIDACION_FALLIDA`.

---

### RN-12 — Desactivación inmediata

**Regla:** al poner `activo = false` o `verificado = false`, el artículo deja de ser elegible en la siguiente consulta, aunque el vector siga en Qdrant.

**Implementación:** `cambiarEstadoArticulo` persiste el cambio y solicita al Flujo 1 la sincronización (best-effort) tanto al desactivar como al volver elegible el artículo. Si n8n falla, el backend igual lo excluye de respuestas RAG y devuelve `reindexacion: "fallida"`.

**Verificación:** Prueba #6; el campo `elegibleRag` pasa a `false` y la consulta devuelve `SIN_RESULTADOS` si era la única fuente.

---

## 3. Matriz de validación por capa

| Validación | `express-validator` | Servicio | PostgreSQL |
|---|---|---|---|
| Campos obligatorios y longitudes | ✅ | — | `NOT NULL`, `VARCHAR(n)` |
| Enums (`prioridad`, `estado`) | ✅ | — | Tipo enum |
| Descripción vacía | ✅ | ✅ (defensa) | — |
| Categoría/usuario existente | — | ✅ | FK |
| Fuente activa/verificada | — | ✅ | Índice `(activo, verificado)` |
| Fechas coherentes | ✅ (rango de filtros) | ✅ (estado) | `CHECK` |
| Similitud 0–1 | — | ✅ (umbral) | `CHECK` |
| Puntuación 1–5 | ✅ | — | `CHECK` |
| Un artículo por respuesta | — | — | `UNIQUE(respuesta_id, articulo_id)` |
| Una respuesta por consulta | — | — | `UNIQUE(consulta_id)` |

---

## 4. Reglas que no se negocian

1. El frontend **nunca** llama a n8n, Qdrant ni Gemini.
2. El backend **nunca** inventa una solución si no hay fuentes válidas.
3. El backend **nunca** responde con datos que no existan en PostgreSQL.
4. El backend **nunca** registra una consulta como `RESPONDIDA` sin `RespuestaIA` y al menos una `FuenteRespuesta`.
5. El backend **nunca** arranca sin validar su configuración.
6. El repositorio **nunca** contiene claves reales.
