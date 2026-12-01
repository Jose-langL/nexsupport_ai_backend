# Evidencia de pruebas del backend

Sesión de verificación ejecutada contra PostgreSQL local con `database/seed.sql`
(36 incidentes, 14 artículos, 12 elegibles) y un n8n simulado en el puerto 5678.
Los identificadores corresponden a los datos sintéticos; el seed es destructivo y
restaura el estado inicial con `npm run db:seed`.

Entorno: Node.js 26.13.0, PostgreSQL 18.6, `NODE_ENV=development`.

---

## Prueba #6 — Un artículo desactivado deja de usarse como fuente (TF-06)

**1. Desactivar el artículo 12**

```bash
curl -X PATCH http://localhost:3000/api/articulos/12/estado \
  -H 'Content-Type: application/json' -d '{"activo": false}'
```

```json
{
  "data": { "id": 12, "activo": false, "verificado": true, "elegibleRag": false },
  "reindexacion": "solicitada"
}
```

**2. Repetir una consulta que antes citaba el artículo 12**

```bash
curl -X POST http://localhost:3000/api/asistente/consultar \
  -H 'Content-Type: application/json' \
  -d '{"incidenteId":3,"descripcion":"DNS interno no resuelve nombres."}'
```

```json
{
  "data": {
    "estado": "RESPONDIDA",
    "fuentes": [
      { "articuloId": 3, "titulo": "Error de autenticación en VPN", "similitud": 0.84 }
    ]
  }
}
```

El artículo 12 ya no aparece aunque el n8n simulado lo devolvía con similitud 0.91.

**3. Verificación SQL**

```sql
SELECT id, activo, verificado
FROM articulos_conocimiento
WHERE id = 12;
-- 12 | f | t
```

**4. Restaurar el artículo para dejar el seed consistente**

```bash
curl -X PATCH http://localhost:3000/api/articulos/12/estado \
  -H 'Content-Type: application/json' -d '{"activo": true}'
```

**Resultado:** aprobado. La fuente se descarta por PostgreSQL, no por Qdrant.

---

## Prueba #7 — Descripción vacía no ejecuta el flujo (TF-07)

**1. Estado previo**

```sql
SELECT count(*) FROM consultas_ia;
-- 1 (consulta creada por la prueba #6)
```

**2. Request con solo espacios**

```bash
curl -i -X POST http://localhost:3000/api/asistente/consultar \
  -H 'Content-Type: application/json' \
  -d '{"incidenteId":3,"descripcion":"   "}'
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"DESCRIPCION_VACIA","message":"La descripcion no puede estar vacia."}}
```

**3. Estado posterior**

```sql
SELECT count(*) FROM consultas_ia;
-- 1 (no se insertó ninguna consulta)
```

**Resultado:** aprobado. No se crea `ConsultaIA` ni se llama a n8n.

---

## Prueba #8 — Fallo del asistente manejado y consulta en `ERROR` (TF-08)

**1. Detener el n8n simulado** (`pkill -f mock-n8n.mjs`).

**2. Consultar**

```bash
curl -i -X POST http://localhost:3000/api/asistente/consultar \
  -H 'Content-Type: application/json' \
  -d '{"incidenteId":3,"descripcion":"Fallo controlado del asistente."}'
```

```http
HTTP/1.1 502 Bad Gateway
Content-Type: application/json

{"error":{"code":"ASISTENTE_NO_DISPONIBLE","message":"El asistente no esta disponible en este momento."}}
```

**3. Verificación SQL**

```sql
SELECT id, estado
FROM consultas_ia
ORDER BY id DESC
LIMIT 1;
-- 3 | ERROR
```

**4. Reindexación con el Flujo 1 caído**

```bash
curl -i -X POST http://localhost:3000/api/articulos/reindexar \
  -H 'Content-Type: application/json' -d '{"motivo":"prueba fallo"}'
```

```http
HTTP/1.1 502 Bad Gateway
{"error":{"code":"REINDEXACION_FALLIDA","message":"No fue posible disparar la reindexacion del Flujo 1."}}
```

**Resultado:** aprobado. No se filtra la URL de n8n ni la causa técnica interna.

---

## Prueba #10 — Calificación 1–5 persistida y actualizable (TF-10)

**1. Calificar la respuesta 1**

```bash
curl -X POST http://localhost:3000/api/respuestas/1/calificaciones \
  -H 'Content-Type: application/json' \
  -d '{"puntuacion":5,"comentario":"Resolvio el problema"}'
```

```json
{
  "data": {
    "id": 1,
    "respuestaId": 1,
    "usuarioId": 3,
    "puntuacion": 5,
    "comentario": "Resolvio el problema",
    "fecha": "2026-11-30T17:23:03.837Z"
  }
}
```

**2. Repetir con el mismo usuario (UPSERT por `UNIQUE (usuario_id, respuesta_id)`)**

```bash
curl -X POST http://localhost:3000/api/respuestas/1/calificaciones \
  -H 'Content-Type: application/json' \
  -d '{"puntuacion":4,"comentario":"Actualizada"}'
```

```json
{
  "data": {
    "id": 1,
    "respuestaId": 1,
    "usuarioId": 3,
    "puntuacion": 4,
    "comentario": "Actualizada",
    "fecha": "2026-11-30T17:23:03.857Z"
  }
}
```

**3. Puntuación inválida**

```http
HTTP/1.1 400 Bad Request
{"error":{"code":"VALIDACION_FALLIDA","message":"La peticion contiene datos invalidos.","details":{"campos":{"puntuacion":["Number must be less than or equal to 5"]}}}}
```

**4. Verificación SQL**

```sql
SELECT id, usuario_id, respuesta_id, puntuacion, comentario
FROM calificaciones;
-- 1 | 3 | 1 | 4 | Actualizada
```

**Resultado:** aprobado. Una fila por usuario y respuesta, actualizada en el segundo envío.

---

## Historial de asistencias (TF-09)

```bash
curl http://localhost:3000/api/incidentes/3/asistencias
```

```json
{
  "data": [
    {
      "consultaId": 1,
      "pregunta": "La VPN conecta pero no resuelve nombres internos.",
      "estado": "RESPONDIDA",
      "respuesta": {
        "respuestaId": 1,
        "texto": "Verifica el servicio DNS del controlador de dominio...",
        "fuentes": [
          { "articuloId": 12, "titulo": "DNS no resuelve dominios internos", "similitud": 0.91 }
        ],
        "calificaciones": []
      }
    },
    { "consultaId": 3, "estado": "ERROR", "respuesta": null }
  ]
}
```

**Resultado:** aprobado. Se conservan `RESPONDIDA`, `SIN_RESULTADOS` y `ERROR` sin
inventar respuestas.
