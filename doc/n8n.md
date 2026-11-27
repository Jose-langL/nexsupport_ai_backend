# Automatización e IA (n8n + Qdrant + Google Gemini)

n8n orquesta los **Flujos 1 (Indexación)** y **2 (RAG)** comunicando la lógica de negocio con **Qdrant** y **Google Gemini**.

> [!WARNING]
> **Pendiente por confirmar (`[PENDIENTE]`):** El detalle paso a paso de la Sección 8 del documento original no llegó completo. Marcar y confirmar con el profesor si la validación de artículos activos en Flujo 2 se hace consultando directamente la BD desde n8n o llamando a un endpoint de Spring Boot (y si el hash de deduplicación se guarda en BD o solo en el payload de Qdrant).

---

## 1. Reglas técnicas de Google Gemini y Qdrant

1. **Verificación obligatoria en documentación oficial:** Antes de configurar los nodos HTTP/Gemini en Etapa 3, verificar en *Google AI for Developers* (`ai.google.dev`) los nombres vigentes y límites de:
   - Modelo de embeddings (referencia del proyecto: `gemini-embedding-001`).
   - Modelo de generación (referencia del proyecto: familia `gemini-2.5-flash`).
2. **Dimensión fija del vector:** La dimensión del embedding devuelto por Gemini debe fijarse **una sola vez** (ej. mediante variable `QDRANT_VECTOR_SIZE` y `outputDimensionality` si el modelo lo soporta) y coincidir exactamente con `vectors.size` de la colección en Qdrant. **Si cambia el modelo o la dimensión, la colección debe eliminarse y reindexarse por completo.**
3. **Tipos de tarea (`task_type`) diferenciados:**
   - **Flujo 1 (artículos):** usar `RETRIEVAL_DOCUMENT`.
   - **Flujo 2 (consulta de incidente):** usar `RETRIEVAL_QUERY`.
4. **Credenciales:** La clave `GEMINI_API_KEY` se inyecta únicamente por variables de entorno en n8n; nunca se escribe literal dentro de nodos ni en los JSON exportados.

---

## 2. Flujo 1 — Indexación de artículos (RF03)

Objetivo: Leer artículos **activos y verificados**, evitar duplicados o re-embeddings innecesarios y hacer upsert en Qdrant.

### Secuencia recomendada
1. **Trigger:** Manual / Programado (Cron) / Webhook disparado desde Spring Boot al aprobar o actualizar un artículo.
2. **Lectura de fuente de verdad:** Consultar artículos donde `activo = true AND verificado = true` (y detectar artículos desactivados para limpiarlos de Qdrant o marcarlos inactivos).
3. **Control de duplicados (idempotencia):**
   - Usar `articulo_id` (entero positivo) como `id` del punto en Qdrant para que un re-procesamiento sobrescriba en lugar de duplicar.
   - Calcular `contenido_hash` (SHA-256 del texto concatenado: título + problema + síntomas + causa + solución). Si el punto ya existe en Qdrant con el mismo hash, omitir la llamada a Gemini (ahorra cuota API).
4. **Generar embedding en Gemini:** Invocar endpoint `embedContent` con `taskType: "RETRIEVAL_DOCUMENT"`.
5. **Upsert en Qdrant:** Enviar `id`, `vector` y `payload` (`articulo_id`, `titulo`, `categoria`, `activo`, `verificado`, `contenido_hash`).
6. **Registro de resultado:** Retornar o registrar cuántos artículos fueron indexados, omitidos por sin cambios o fallidos.

### Fragmento parcial: creación de colección en Qdrant

```json
{
  "vectors": {
    "size": 3072,
    "distance": "Cosine"
  }
}
```
> *Nota para el equipo:* Confirmar el valor exacto de `size` según la documentación vigente del modelo de Gemini elegido antes de ejecutar el `PUT /collections/{nombre}` en Qdrant.

---

## 3. Flujo 2 — Asistente RAG y Búsqueda Semántica (RF04 y RF05)

Objetivo: Recibir una consulta desde Spring Boot, recuperar 3–5 artículos relevantes sobre un umbral, validar contra BD relacional y responder **solo** con esas fuentes.

### Secuencia recomendada
1. **Webhook POST (desde Spring Boot):** Recibe `{ "consultaId": 12, "descripcion": "...", "topK": 5, "umbral": 0.68 }`.
2. **Guardia de entrada:** Si `descripcion` viene vacía, cortar el flujo y devolver error HTTP 400 (refuerza la validación previa de Spring Boot — Prueba #7).
3. **Embedding de consulta:** Llamar a Gemini `embedContent` con `taskType: "RETRIEVAL_QUERY"`.
4. **Búsqueda en Qdrant:** Consultar `POST /collections/{nombre}/points/search` con `limit` entre 3 y 5, `score_threshold` igual al umbral configurado y `with_payload: true`.
5. **Validación contra base relacional (obligatoria):** Para los IDs devueltos, consultar la BD relacional (o endpoint de Spring Boot) y conservar **únicamente** los que sigan teniendo `activo = true AND verificado = true` (Prueba #6).
6. **Decisión de cobertura:**
   - Si no quedan artículos válidos → **NO llamar al modelo generativo**. Responder a Spring Boot con `{ "estado": "SIN_RESULTADOS", "fuentes": [], "respuesta": null }`.
   - Si hay >= 1 artículo válido → construir prompt estricto para Gemini (`gemini-2.5-flash` o vigente) ordenando responder **exclusivamente** con el contexto recuperado, entregando solución sugerida y pasos.
7. **Respuesta estructurada hacia Spring Boot:** Devolver JSON con `estado: "RESPONDIDA"`, `solucionSugerida`, `pasos`, y arreglo `fuentes` (`articuloId`, `titulo`, `similitud`).

### Fragmento parcial: petición a Gemini `embedContent` (verificar URL/versión en `ai.google.dev`)

```json
{
  "model": "models/gemini-embedding-001",
  "content": {
    "parts": [{ "text": "{{ $json.texto }}" }]
  },
  "taskType": "RETRIEVAL_QUERY"
}
```

### Fragmento parcial: respuesta esperada por Spring Boot desde el Webhook de Flujo 2

```json
{
  "estado": "RESPONDIDA",
  "solucionSugerida": "Resumen de la solución basada únicamente en los artículos...",
  "pasos": [
    "1. Verificar enlace físico o interfaz de red...",
    "2. Reiniciar el servicio DNS local..."
  ],
  "fuentes": [
    { "articuloId": 4, "titulo": "Falla intermitente de DNS corporativo", "similitud": 0.84 }
  ]
}
```

---

## 4. Calibración del umbral de similitud (justificación obligatoria)

El umbral **no debe elegirse al azar**. El equipo debe documentar una tabla de calibración en Etapa 4 ejecutando al menos:
- **5 consultas con coincidencia esperada** (redacciones distintas a los síntomas del artículo).
- **5 consultas sin cobertura** (incidentes de temas no documentados o texto irrelevante).

Registrar los puntajes `score` devueltos por Qdrant para ambos grupos y elegir el umbral en el punto que separe verdaderos positivos de falsos positivos (por ejemplo, entre `0.60` y `0.75` con métrica Cosine), justificando el valor elegido en `docs/testing/README.md` y configurándolo en `.env` (`RAG_SIMILARITY_THRESHOLD`).

---

## 5. Manejo de errores (Prueba #8)

Configurar el nodo HTTP hacia Gemini con manejo de fallos (`Continue Using Error Output` o rama de error) para capturar códigos `429` (cuota), `401/403` o timeouts, y responder a Spring Boot un payload controlado con estado `ERROR` para que `ConsultaIA` quede auditada correctamente.
