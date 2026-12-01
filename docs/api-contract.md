# Contrato de API — Next Support Backend

Base URL local: `http://localhost:3000/api`  
Swagger UI: `http://localhost:3000/api/docs`  
Especificación cruda: `http://localhost:3000/api/openapi.json`

---

## 1. Convenciones generales

| Tema | Regla |
|---|---|
| Formato | JSON UTF-8 en request y response |
| Content-Type | `application/json` |
| Fechas | ISO-8601 (`2026-11-28T14:30:00.000Z`) |
| Identificadores | Enteros positivos |
| Campos | `camelCase` en la API; `snake_case` solo en la base de datos |
| Éxito | `{ "data": ... }` |
| Listas | `{ "data": [...], "paginacion": { page, limit, total, totalPaginas } }` |
| Error | `{ "error": { "code", "message", "details"? } }` |
| Paginación | `page >= 1`, `limit` entre 1 y 100, defaults `1` y `20` |
| Autenticación | JWT Bearer para rutas protegidas; login en `/api/auth/login`. `/api/internal/*` exige `x-internal-token` para n8n |

### Códigos de error estables

| HTTP | `code` | Cuándo ocurre |
|---|---|---|
| 400 | `VALIDACION_FALLIDA` | La validación rechaza body, query o params |
| 400 | `DESCRIPCION_VACIA` | Consulta RAG con texto vacío o solo espacios (Prueba #7) |
| 400 | `CATEGORIA_INEXISTENTE` | Alta de incidente con categoría inexistente |
| 400 | `USUARIO_INEXISTENTE` | Alta de incidente, artículo o calificación con usuario inexistente |
| 400 | `AREA_INEXISTENTE` | Alta de usuario con área inexistente o inactiva |
| 400 | `JSON_INVALIDO` | El body no es JSON válido |
| 401 | `TOKEN_INTERNO_INVALIDO` | Falta o no coincide `x-internal-token` en `/api/internal/*` |
| 404 | `RUTA_NO_ENCONTRADA` | Endpoint inexistente |
| 404 | `INCIDENTE_NO_ENCONTRADO` | Incidente inexistente |
| 404 | `ARTICULO_NO_ENCONTRADO` | Artículo inexistente |
| 404 | `RESPUESTA_NO_ENCONTRADA` | Respuesta inexistente al calificar |
| 404 | `REGISTRO_NO_ENCONTRADO` | La operación SQL no encuentra el registro esperado |
| 409 | `REGISTRO_DUPLICADO` | Violación de una restricción `UNIQUE` de PostgreSQL |
| 409 | `REFERENCIA_INVALIDA` | Violación de una clave foránea de PostgreSQL |
| 413 | `CUERPO_DEMASIADO_GRANDE` | El body supera el límite de 1 MB |
| 429 | `DEMASIADAS_PETICIONES` | Se superan 120 peticiones por minuto desde la misma IP |
| 429 | `DEMASIADOS_INTENTOS_LOGIN` | Se superan 10 intentos de login por minuto desde la misma IP |
| 502 | `N8N_RESPUESTA_INVALIDA` | n8n devuelve una respuesta con formato inválido |
| 502 | `ASISTENTE_NO_DISPONIBLE` | n8n/Gemini caído, error de red o HTTP de error (Prueba #8) |
| 502 | `ASISTENTE_ERROR` | n8n devuelve `estado: "ERROR"` |
| 502 | `ASISTENTE_SIN_TEXTO` | n8n devuelve fuentes pero sin texto |
| 502 | `REINDEXACION_FALLIDA` | No se pudo disparar el Flujo 1 |
| 503 | `DB_NO_DISPONIBLE` | Healthcheck o inicialización sin conexión a PostgreSQL |
| 504 | `N8N_TIMEOUT` | n8n supera `N8N_TIMEOUT_MS` |
| 500 | `ERROR_INTERNO` | Error no controlado |

> `N8N_INACCESIBLE` es un código interno del cliente n8n: los fallos de red se traducen a `ASISTENTE_NO_DISPONIBLE` (consulta RAG) o `REINDEXACION_FALLIDA` (reindexación), y la sincronización de artículos los registra sin romper la operación.

---

## 2. Salud

### `GET /api/health`

Verifica API y PostgreSQL.

**200**

```json
{
  "data": {
    "status": "ok",
    "database": "ok",
    "uptimeSegundos": 42,
    "timestamp": "2026-11-28T14:30:00.000Z"
  }
}
```

**503**

```json
{
  "error": {
    "code": "DB_NO_DISPONIBLE",
    "message": "La base de datos no responde.",
    "details": { "causa": "connect ECONNREFUSED" }
  }
}
```

> `details` solo se incluye fuera de producción para no exponer mensajes internos de PostgreSQL.

## 3. Autenticación

### `POST /api/auth/login`

**Request**

```json
{ "correo": "ana.morales@example.com", "password": "<password>" }
```

**200** devuelve `{ "data": { "token", "tokenType": "Bearer", "expiraEn", "usuario" } }`.
Credenciales no válidas, incluidas las de cuentas inactivas, devuelven
`401 CREDENCIALES_INVALIDAS`.

### `GET /api/auth/areas`

Ruta pública que devuelve solo `{ id, nombre }` para cada área activa, para
completar el selector del formulario de registro.

### `POST /api/auth/register`

Ruta pública con límite de cinco intentos por IP y hora. Acepta:

```json
{
  "nombre": "Usuario Nuevo",
  "correo": "usuario@example.com",
  "password": "contrasena-segura",
  "areaId": 1
}
```

El backend asigna siempre el rol `USUARIO` y estado activo. Responde `201` con
la misma estructura de sesión que el login. Un correo ya registrado devuelve
`409 REGISTRO_DUPLICADO`; un área inactiva o inexistente devuelve `400`.

### `GET /api/auth/me`

Requiere `Authorization: Bearer <JWT>` y devuelve el usuario autenticado en
`data`. Todas las demás rutas `/api/*` requieren Bearer, salvo salud,
documentación, login, lista de áreas de registro y registro. `/api/internal/*`
usa además `x-internal-token`.

```http
Authorization: Bearer <JWT>
```

---

## 4. Incidentes (RF01)

### `POST /api/incidentes`

**Request**

```json
{
  "titulo": "Sin acceso a la red corporativa",
  "descripcion": "El usuario no puede acceder a los recursos internos desde su equipo.",
  "categoriaId": 1,
  "prioridad": "ALTA",
  "usuarioId": 2
}
```

**201**

```json
{
  "data": {
    "id": 41,
    "titulo": "Sin acceso a la red corporativa",
    "descripcion": "El usuario no puede acceder a los recursos internos desde su equipo.",
    "categoriaId": 1,
    "categoria": { "id": 1, "nombre": "Conectividad" },
    "prioridad": "ALTA",
    "estado": "ABIERTO",
    "fechaCreacion": "2026-11-28T14:30:00.000Z",
    "fechaResolucion": null,
    "usuarioId": 2,
    "usuario": { "id": 2, "nombre": "Luis Ramirez", "area": "Soporte Nivel 2" }
  }
}
```

**Errores:** `400 VALIDACION_FALLIDA`, `400 CATEGORIA_INEXISTENTE`, `400 USUARIO_INEXISTENTE`.

---

### `GET /api/incidentes`

**Query params**

| Param | Tipo | Ejemplo | Nota |
|---|---|---|---|
| `fechaInicio` | ISO date | `2026-10-01` | Inclusivo |
| `fechaFin` | ISO date | `2026-11-28` (incluye el dia completo) | Inclusivo: se interpreta hasta las 23:59:59.999 UTC |
| `categoriaId` | int | `1` | — |
| `prioridad` | enum | `ALTA` | `BAJA`, `MEDIA`, `ALTA`, `CRITICA` |
| `estado` | enum | `ABIERTO` | `ABIERTO`, `EN_PROGRESO`, `RESUELTO`, `CERRADO` |
| `page` | int | `1` | Default 1 |
| `limit` | int | `20` | Máximo 100 |

**200**

```json
{
  "data": [
    {
      "id": 40,
      "titulo": "DNS interno no resuelve nombres",
      "categoriaId": 1,
      "categoria": { "id": 1, "nombre": "Conectividad" },
      "prioridad": "CRITICA",
      "estado": "ABIERTO",
      "fechaCreacion": "2026-11-27T10:00:00.000Z",
      "fechaResolucion": null,
      "usuarioId": 3
    }
  ],
  "paginacion": { "page": 1, "limit": 20, "total": 40, "totalPaginas": 2 }
}
```

**Errores:** `400 VALIDACION_FALLIDA` si el rango de fechas está invertido o un enum no existe.

---

### `GET /api/incidentes/:id`

Devuelve el incidente con sus consultas IA, respuestas, fuentes y calificaciones.

**200** (resumen)

```json
{
  "data": {
    "id": 3,
    "titulo": "Error al abrir el ERP",
    "consultas": [
      {
        "consultaId": 1,
        "pregunta": "La VPN conecta pero no resuelve nombres internos.",
        "fecha": "2026-11-20T09:00:00.000Z",
        "estado": "RESPONDIDA",
        "respuesta": {
          "respuestaId": 1,
          "texto": "Verifica el servicio DNS...",
          "fuentes": [
            { "articuloId": 1, "titulo": "Falla intermitente de DNS corporativo", "similitud": 0.91 }
          ],
          "calificaciones": [{ "id": 1, "puntuacion": 5, "comentario": "Útil" }]
        }
      }
    ]
  }
}
```

**Errores:** `404 INCIDENTE_NO_ENCONTRADO`.

---

### `PATCH /api/incidentes/:id/estado`

**Request**

```json
{ "estado": "RESUELTO" }
```

- Si el estado es `RESUELTO` o `CERRADO`, se asigna `fechaResolucion` (si no existía).
- Si se reabre (`ABIERTO` o `EN_PROGRESO`), `fechaResolucion` vuelve a `null`.

**200:** incidente actualizado.  
**Errores:** `400 VALIDACION_FALLIDA`, `404 INCIDENTE_NO_ENCONTRADO`.

---

## 5. Base de conocimiento (RF02 / RF03)

### `POST /api/articulos`

**Request**

```json
{
  "titulo": "VPN no establece conexión por certificado vencido",
  "problema": "El cliente VPN rechaza la conexión con error de certificado.",
  "sintomas": "Mensaje de certificado expirado y reconexión en bucle.",
  "causa": "Certificado del gateway VPN vencido.",
  "solucion": "Renovar el certificado, reiniciar el servicio y validar desde un cliente externo.",
  "activo": true,
  "verificado": true
}
```

**201**

```json
{
  "data": {
    "id": 15,
    "titulo": "VPN no establece conexión por certificado vencido",
    "activo": true,
    "verificado": true,
    "elegibleRag": true,
    "contenidoHash": "8f14e45fceea167a5a36dedd4bea2543..."
  },
  "reindexacion": "solicitada"
}
```

El backend calcula `contenidoHash = SHA-256(titulo|problema|sintomas|causa|solucion)`. Ese hash debe coincidir con el que usa el Flujo 1 de n8n para evitar reindexaciones innecesarias.

El contrato de respuesta es `{ data, reindexacion }`:
- `reindexacion` es `no_requerida` cuando el artículo creado no es elegible (`activo && verificado` falso).
- Es `solicitada` cuando el artículo es elegible; si n8n falla, la respuesta llega con `reindexacion: "fallida"` pero el artículo queda persistido.

Cuando un artículo elegible se crea o cambia, o cuando cambia su elegibilidad, el backend notifica al Flujo 1 con `{ articuloId, motivo, elegible, contenidoHash }`. `motivo` es `creacion`, `actualizacion` o `cambio_estado`; `elegible` permite a n8n hacer upsert o borrar el punto de Qdrant sin consultar la base relacional.

**Errores:** `400 VALIDACION_FALLIDA`.

---

### `GET /api/articulos`

| Param | Tipo | Efecto |
|---|---|---|
| `soloElegibles` | `true`/`false` | Si es `true`, filtra `activo = true AND verificado = true` |
| `busqueda` | string | `contains` insensible en título, problema y síntomas |
| `page` / `limit` | int | Paginación |

**200**

```json
{
  "data": [
    {
      "id": 1,
      "titulo": "Falla intermitente de DNS corporativo",
      "activo": true,
      "verificado": true,
      "elegibleRag": true
    }
  ],
  "paginacion": { "page": 1, "limit": 20, "total": 12, "totalPaginas": 1 }
}
```

---

### `GET /api/articulos/:id` · `PUT /api/articulos/:id`

`GET` devuelve el artículo completo. `PUT` acepta los mismos campos que el alta (todos opcionales) y **recalcula** `contenidoHash`.

**200**

```json
{
  "data": {
    "id": 15,
    "titulo": "VPN no establece conexión por certificado vencido",
    "activo": true,
    "verificado": true,
    "elegibleRag": true,
    "contenidoHash": "8f14e45fceea167a5a36dedd4bea2543..."
  },
  "reindexacion": "actualizacion"
}
```

- `reindexacion` es `no_requerida` si el texto no cambió y la elegibilidad no cambió.
- Es `solicitada` si el contenido cambió con `activo && verificado` verdadero, o si la elegibilidad cambió.
- En cualquier caso de reindexación, si n8n falla la respuesta incluye `"reindexacion": "fallida"` y la BD conserva el artículo actualizado (la base sigue siendo la fuente de verdad).

**Errores:** `400 VALIDACION_FALLIDA`, `404 ARTICULO_NO_ENCONTRADO`.

---

### `PATCH /api/articulos/:id/estado`

**Request**

```json
{ "activo": false }
```

**200**

```json
{
  "data": {
    "id": 1,
    "activo": false,
    "verificado": true,
    "elegibleRag": false
  },
  "reindexacion": "solicitada"
}
```

- `reindexacion` puede ser `solicitada`, `fallida` o `no_requerida`.
- Si n8n está caído, el cambio se persiste igual y la validación del backend excluye el artículo (Prueba #6).

---

### `POST /api/articulos/reindexar`

Dispara el Flujo 1 de n8n.

**Request (opcional)**

```json
{ "articuloId": 15, "motivo": "manual" }
```

Ambos campos son opcionales: `articuloId` limita la reindexación a un artículo y `motivo` es texto de 1 a 120 caracteres. Cualquier campo desconocido devuelve `400 VALIDACION_FALLIDA`.

**200**

```json
{
  "data": {
    "estado": "COMPLETADA",
    "resultado": { "estado": "OK", "accion": "SINCRONIZADO", "articulosProcesados": 12 }
  }
}
```

**Errores:** `502 REINDEXACION_FALLIDA`.

---

## 6. Asistente RAG (RF04 / RF05)

### `POST /api/asistente/consultar`

**Request**

```json
{
  "incidenteId": 3,
  "descripcion": "La VPN conecta pero no resuelve nombres internos."
}
```

`usuarioId` es opcional: si se omite, la consulta se atribuye al usuario del
incidente. Si se envía, debe existir (`400 USUARIO_INEXISTENTE`).

**200 — RESPONDIDA**

```json
{
  "data": {
    "consultaId": 6,
    "respuestaId": 4,
    "estado": "RESPONDIDA",
    "solucionSugerida": "Verifica el servicio DNS del controlador de dominio...",
    "pasos": [
      "Verificar el estado del servicio DNS.",
      "Limpiar la caché del controlador.",
      "Reiniciar el servicio y probar desde el cliente VPN."
    ],
    "fuentes": [
      { "articuloId": 1, "titulo": "Falla intermitente de DNS corporativo", "similitud": 0.91 },
      { "articuloId": 2, "titulo": "VPN no establece conexión por certificado vencido", "similitud": 0.84 }
    ]
  }
}
```

**200 — SIN_RESULTADOS**

```json
{
  "data": {
    "consultaId": 7,
    "estado": "SIN_RESULTADOS",
    "solucionSugerida": null,
    "pasos": [],
    "fuentes": []
  }
}
```

**Errores relevantes**

| HTTP | code | Escenario |
|---|---|---|
| 400 | `DESCRIPCION_VACIA` | `""` o `"   "`; no se crea consulta ni se llama a n8n (Prueba #7) |
| 404 | `INCIDENTE_NO_ENCONTRADO` | `incidenteId` inexistente |
| 502 | `ASISTENTE_NO_DISPONIBLE` | n8n caído, error de red o HTTP de error; la consulta queda `ERROR` (Prueba #8) |
| 502 | `N8N_RESPUESTA_INVALIDA` | n8n responde `200` con un JSON que no cumple el contrato |
| 502 | `ASISTENTE_ERROR` | n8n devuelve `estado: "ERROR"`; la consulta queda `ERROR` |
| 502 | `ASISTENTE_SIN_TEXTO` | n8n devuelve fuentes pero sin `solucionSugerida`/`respuesta` |
| 504 | `N8N_TIMEOUT` | n8n supera el timeout; la consulta queda `ERROR` |

> El backend revalida cada `articuloId` contra PostgreSQL. Un artículo inactivo o no verificado se descarta aunque Qdrant lo devuelva (Prueba #6).

---

### `GET /api/incidentes/:id/asistencias` (RF08 / Prueba #9)

**200**

```json
{
  "data": [
    {
      "consultaId": 1,
      "pregunta": "La VPN conecta pero no resuelve nombres internos.",
      "fecha": "2026-11-20T09:00:00.000Z",
      "estado": "RESPONDIDA",
      "respuesta": {
        "respuestaId": 1,
        "texto": "Verifica el servicio DNS...",
        "fecha": "2026-11-20T09:00:03.000Z",
        "fuentes": [{ "articuloId": 1, "titulo": "Falla intermitente de DNS corporativo", "similitud": 0.91 }],
        "calificaciones": [{ "id": 1, "puntuacion": 5, "comentario": "Resolvió el problema", "fecha": "2026-11-20T09:10:00.000Z" }]
      }
    },
    {
      "consultaId": 2,
      "pregunta": "¿Cómo configuro una impresora no documentada?",
      "fecha": "2026-11-21T10:00:00.000Z",
      "estado": "SIN_RESULTADOS",
      "respuesta": null
    }
  ]
}
```

---

## 7. Evaluación (RF08 / Prueba #10)

### `POST /api/respuestas/:id/calificaciones`

`calificaciones.usuario_id` identifica al usuario autenticado y es `NOT NULL`.
El controlador deriva `usuarioId` del JWT; un usuario regular no puede calificar
en nombre de otra persona. Un administrador puede especificar otro usuario. La restricción
`UNIQUE (usuario_id, respuesta_id)` permite una sola fila por usuario y respuesta: si
el mismo usuario vuelve a calificar, el servicio actualiza `puntuacion`, `comentario`
y `fecha` (UPSERT) y responde igualmente `201`.

**Request**

```json
{ "puntuacion": 5, "comentario": "Resolvió el problema en el primer intento." }
```

**201**

```json
{
  "data": {
    "id": 3,
    "respuestaId": 4,
    "usuarioId": 3,
    "puntuacion": 5,
    "comentario": "Resolvió el problema en el primer intento.",
    "fecha": "2026-11-28T14:35:00.000Z"
  }
}
```

**Errores:** `400 VALIDACION_FALLIDA` (puntuación no entera o fuera de 1–5),
`400 USUARIO_INEXISTENTE` (si se envía `usuarioId` y no existe),
`404 RESPUESTA_NO_ENCONTRADA`.

> El promedio y el histograma de `/api/analitica/calificaciones` se calculan con las
> filas reales de `calificaciones`; no se inventan valores.

---

## 8. Analítica (RF06 / RF07)

Todos los endpoints aceptan los mismos filtros opcionales:

| Param | Tipo | Ejemplo |
|---|---|---|
| `fechaInicio` | ISO date | `2026-10-01` |
| `fechaFin` | ISO date | `2026-11-28` (incluye el dia completo) |
| `categoriaId` | int | `1` |
| `prioridad` | enum | `ALTA` |

### `GET /api/analitica/resumen`

```json
{
  "data": {
    "total": 40,
    "abiertos": 8,
    "enProgreso": 8,
    "resueltos": 16,
    "cerrados": 8,
    "porcentajeResolucion": 60,
    "promedioHoras": 23.4,
    "porEstado": [
      { "estado": "RESUELTO", "total": 16 },
      { "estado": "ABIERTO", "total": 8 }
    ],
    "porPrioridad": [
      { "prioridad": "ALTA", "total": 10 }
    ]
  }
}
```

### `GET /api/analitica/tendencia-semanal`

```json
{
  "data": [
    { "semana": "2026-10-05", "total": 5 },
    { "semana": "2026-10-12", "total": 7 }
  ]
}
```

### `GET /api/analitica/por-categoria`

```json
{
  "data": [
    { "categoriaId": 1, "categoria": "Conectividad", "total": 10, "porcentaje": 25 }
  ]
}
```

### `GET /api/analitica/rag`

```json
{
  "data": [
    { "estado": "RESPONDIDA", "total": 3, "porcentaje": 60 },
    { "estado": "SIN_RESULTADOS", "total": 1, "porcentaje": 20 },
    { "estado": "ERROR", "total": 1, "porcentaje": 20 }
  ]
}
```

### `GET /api/analitica/calificaciones`

```json
{
  "data": {
    "total": 2,
    "promedio": 4.5,
    "histograma": [
      { "puntuacion": 1, "total": 0 },
      { "puntuacion": 2, "total": 0 },
      { "puntuacion": 3, "total": 0 },
      { "puntuacion": 4, "total": 1 },
      { "puntuacion": 5, "total": 1 }
    ]
  }
}
```

### `GET /api/analitica/dashboard`

Devuelve en una sola respuesta `{ resumen, porCategoria, tendenciaSemanal, efectividadRag, calificaciones }`. Es el endpoint que consume el dashboard para evitar 5 llamadas.

---

## 9. Catálogos e integración interna

Estos endpoints cierran las brechas de catálogos detectadas en [02-brechas.md](02-brechas.md):
el frontend necesita listar categorías, usuarios y áreas sin depender de SQL directo.

### `GET /api/categorias` · `POST /api/categorias` · `GET /api/categorias/:id`

**POST** acepta `{ "nombre": "Conectividad", "descripcion": "Redes y enlaces" }` y
responde `201` con `{ data: { id, nombre, descripcion } }`.
**GET** acepta `busqueda`, `page` y `limit` y devuelve la lista paginada. El detalle
responde `404 REGISTRO_NO_ENCONTRADO` si no existe. El nombre es `UNIQUE`, por lo que
un duplicado devuelve `409 REGISTRO_DUPLICADO`.

### `GET /api/usuarios` · `POST /api/usuarios` · `GET /api/usuarios/:id`

**POST** acepta:

```json
{
  "nombre": "Tecnico Prueba",
  "correo": "tecnico.prueba@example.com",
  "password": "Secreta123",
  "rol": "USUARIO",
  "areaId": 1,
  "activo": true
}
```

La contraseña se guarda como `scrypt$<salt>$<derivado>` y **nunca** se devuelve.
**201:**

```json
{
  "data": {
    "id": 9,
    "nombre": "Tecnico Prueba",
    "correo": "tecnico.prueba@example.com",
    "rol": "USUARIO",
    "areaId": 1,
    "area": { "id": 1, "nombre": "TI" },
    "activo": true,
    "creadoEn": "2026-11-30T17:23:13.208Z"
  }
}
```

**GET** acepta `activo`, `areaId`, `rol`, `busqueda`, `page` y `limit`. Errores:
`400 VALIDACION_FALLIDA`, `400 AREA_INEXISTENTE`, `409 REGISTRO_DUPLICADO` (correo
repetido).

### `GET /api/areas` · `POST /api/areas`

**POST** acepta `{ "nombre": "Soporte Nivel 2", "descripcion": "Mesa especializada", "activo": true }`
y responde `201` con `{ data: { id, nombre, descripcion, activo } }`. **GET** acepta
`activo`, `busqueda`, `page` y `limit`.

### `GET /api/internal/articulos-elegibles`

Endpoint para el Flujo 1 de n8n. Exige `x-internal-token: $INTERNAL_API_TOKEN` (o
`Authorization: Bearer ...`) y devuelve **solo** artículos con `activo = true AND
verificado = true`, incluido su `contenidoHash` para evitar reindexaciones
innecesarias.

```json
{
  "data": [
    {
      "id": 1,
      "titulo": "Falla intermitente de DNS corporativo",
      "problema": "...",
      "sintomas": "...",
      "causa": "...",
      "solucion": "...",
      "contenidoHash": "b765bc89...",
      "fechaActualizacion": "2026-08-01T00:00:00.000Z",
      "indexadoEn": null
    }
  ]
}
```

Sin token o con token inválido: `401 TOKEN_INTERNO_INVALIDO`.

---

## 10. Ejemplos rápidos con cURL

```bash
# Salud
curl http://localhost:3000/api/health

# Crear incidente
curl -X POST http://localhost:3000/api/incidentes \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Sin red en el área 3","descripcion":"Los equipos no obtienen IP por DHCP.","categoriaId":1,"prioridad":"ALTA","usuarioId":1}'

# Listar incidentes de conectividad
curl "http://localhost:3000/api/incidentes?categoriaId=1&estado=ABIERTO&page=1&limit=10"

# Consultar asistente (descripción vacía debe dar 400)
curl -X POST http://localhost:3000/api/asistente/consultar \
  -H "Content-Type: application/json" \
  -d '{"incidenteId":3,"descripcion":"La VPN no resuelve nombres internos."}'

# Calificar una respuesta
curl -X POST http://localhost:3000/api/respuestas/1/calificaciones \
  -H "Content-Type: application/json" \
  -d '{"puntuacion":5,"comentario":"Útil"}'

# Dashboard completo
curl "http://localhost:3000/api/analitica/dashboard?fechaInicio=2026-10-01&fechaFin=2026-11-28"

# Catálogos
curl "http://localhost:3000/api/categorias?page=1&limit=20"
curl "http://localhost:3000/api/usuarios?activo=true&rol=ADMINISTRADOR"
curl "http://localhost:3000/api/areas?activo=true"

# Artículos elegibles para n8n (token interno)
curl -H "x-internal-token: $INTERNAL_API_TOKEN" \
  http://localhost:3000/api/internal/articulos-elegibles
```
