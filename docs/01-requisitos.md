# 01 · Requisitos y trazabilidad

> **Tarea:** T1 · Requisitos y trazabilidad
> **Rama:** `docs/requisitos`
> **Fuente única:** [`00-enunciado.txt`](00-enunciado.txt) (copia literal del enunciado).
> **Estado:** borrador para revisión del equipo. No es un requisito aprobado hasta que el equipo lo valide y el profesor responda los puntos marcados.

---

## 1. Propósito y alcance

Este documento traduce el enunciado del proyecto a requisitos verificables para **el backend**. El frontend vive en otro repositorio; aquí solo se define el contrato HTTP que consumirá.

- **Sí entra:** RF01–RF08, reglas de negocio de la sección 11, las 10 pruebas funcionales, requisitos no funcionales implícitos, entidades y endpoints asociados.
- **No entra:** diseño de pantallas, implementación de código, workflows JSON de n8n, modelo físico definitivo (T3) ni contrato detallado de API (T4). Las rutas de este documento son **propuestas de trazabilidad**; su forma final se aprueba en T4.
- **No se usó el código actual** para redactar T1. El código es evidencia para la Fase B, no mandato.

### Marcadores usados

| Marcador | Significado |
|---|---|
| `[PENDIENTE PROFESOR]` | Requisito contradictorio, incompleto o sin confirmar. No se resuelve por decisión del equipo. |
| `[POR VERIFICAR]` | Dato técnico de Gemini, Qdrant o n8n que debe confirmarse en documentación oficial vigente. |
| `[DECISIÓN EQUIPO]` | Decisión del equipo que aún no tiene aval escrito del profesor. |

---

## 2. Vacíos y contradicciones detectadas en el enunciado

El enunciado llegó con varias secciones vacías. Se conservan literalmente en `00-enunciado.txt` y aquí se registra su impacto. **No se rellenan por inferencia.**

| ID | Sección | Qué falta | Impacto | Marcador |
|---|---|---|---|---|
| VAC-01 | §3 Tecnologías obligatorias | Solo dice "Se conserva la arquitectura tecnológica del proyecto aprobado"; no enumera tecnologías. | No se puede verificar el stack contra el enunciado. | `[PENDIENTE PROFESOR]` |
| VAC-02 | §4 Arquitectura propuesta | Diagrama ausente. | No se pueden verificar componentes, límites ni flujos de red. | `[PENDIENTE PROFESOR]` |
| VAC-03 | §6 Módulo de análisis de datos | Tabla de indicadores ausente ("los siguientes indicadores:" y nada). | RF06 y RF07 quedan sin lista oficial. Se usa una propuesta provisional en T7. | `[PENDIENTE PROFESOR]` (P-01) |
| VAC-04 | §8 Flujos obligatorios de n8n | Flujo 1 y Flujo 2 sin pasos, contratos ni manejo de errores. | RF03 y RF05 no tienen contrato oficial de n8n. | `[PENDIENTE PROFESOR]` (P-02) |
| VAC-05 | §9 Datos iniciales obligatorios | No hay mínimos, distribución ni volúmenes. | Las 10 pruebas y la analítica no tienen datos mínimos garantizados. | `[PENDIENTE PROFESOR]` (P-03) |
| VAC-06 | §3, §7, §11 y entregables | El enunciado pide **Spring Boot** y **relaciones JPA**. La decisión del equipo es Node.js sin framework y SQL con claves foráneas. | Cambia el stack, la capa de persistencia y los entregables. | `[PENDIENTE PROFESOR]` + `[DECISIÓN EQUIPO]` |
| VAC-07 | RF03 y §11 | El enunciado pide **OpenRouter** para embeddings y prohíbe que el frontend lo consuma. La decisión del equipo es **Gemini obligatorio** y OpenRouter solo como alternativa no activa. | Cambia el proveedor de embeddings y las variables de entorno. | `[PENDIENTE PROFESOR]` + `[DECISIÓN EQUIPO]` |
| VAC-08 | §11 vs RF02 | §11 exige que las fuentes estén **activas**; RF02 exige **activas y verificadas**. | Define si un artículo no verificado puede ser fuente. | `[PENDIENTE PROFESOR]` (P-07) |
| VAC-09 | §7 vs RF02 | La entidad `ArticuloConocimiento` tiene un campo `estado`; RF02 habla de activo y verificado. | El modelo de datos debe representar ambos criterios o justificar un enum. | `[PENDIENTE PROFESOR]` (P-07) |
| VAC-10 | RF01 | "usuario responsable" no distingue entre quien reporta y quien atiende. | Afecta la FK de `Incidente` y los filtros por usuario. | `[PENDIENTE PROFESOR]` |
| VAC-11 | RF06 | "tiempos promedio de atención" no define si el reloj inicia al crear o al iniciar la atención. | Afecta la fórmula SQL y el informe. | `[PENDIENTE PROFESOR]` |
| VAC-12 | RF08 | No indica si un usuario puede editar una calificación ya enviada. | El modelo PostgreSQL propuesto permite una calificación por usuario y respuesta; repetirla actualiza la fila existente. Es una decisión del modelo, no una regla explícita del enunciado. | `[DECISIÓN EQUIPO]` |
| VAC-13 | Cierre | "Calificación de tu proyecto:" quedó vacío. | No hay criterios de nota ni rúbrica. | `[PENDIENTE PROFESOR]` |
| VAC-14 | §3/§4 | No se define autenticación de usuarios ni roles. | El MVP no puede asumir login; se declara como riesgo. | `[PENDIENTE PROFESOR]` |

> **Regla de trabajo:** ningún vacío anterior se cierra en T1. Cada uno se traslada a `preguntas-profesor.md` en T12.

---

## 3. Requisitos funcionales

### 3.1 Tabla resumen RF01–RF08

| ID | Texto resumido del enunciado | Criterios verificables (resumen) | Endpoints relacionados (propuesta T4) | Entidades | Componente que lo implementa | Prueba(s) |
|---|---|---|---|---|---|---|
| **RF01** | Registrar incidentes con título, descripción, categoría, prioridad, estado, fecha y usuario responsable; consultar, filtrar y actualizar estado. | Alta válida; rechazo de datos inválidos; listado filtrado y paginado que coincide con SQL; detalle por id; cambio de estado persistido. | `POST /api/incidentes`; `GET /api/incidentes`; `GET /api/incidentes/:id`; `PATCH /api/incidentes/:id/estado`; catálogos `GET/POST /api/categorias` y `GET/POST /api/usuarios`. | `Incidente`, `Categoria`, `Usuario`. | Backend Node.js `[PENDIENTE PROFESOR: sustituye Spring Boot]` + PostgreSQL. | TF-04, TF-09. |
| **RF02** | Administrar artículos con título, problema, síntomas, causa y solución; solo los activos y verificados son fuentes. | CRUD de artículos; cambio de `activo` y `verificado`; `soloElegibles=true` devuelve únicamente `activo AND verificado`; un artículo desactivado nunca aparece como fuente. | `POST /api/articulos`; `GET /api/articulos`; `GET /api/articulos/:id`; `PUT /api/articulos/:id`; `PATCH /api/articulos/:id/estado`. | `ArticuloConocimiento`. | Backend Node.js `[PENDIENTE PROFESOR]` + PostgreSQL; n8n consume elegibles. | TF-02, TF-06. |
| **RF03** | Flujo de n8n que lee artículos, genera embeddings con **OpenRouter** y los guarda en Qdrant, sin duplicados y con actualización. | Reejecutar no duplica; el ID del punto es determinista; editar contenido actualiza el vector; desactivar elimina o excluye el punto; la dimensión coincide con la colección; errores registrados con reintento acotado. | `POST /api/articulos/reindexar`; `GET /api/internal/articulos-elegibles` (interno, token). | `ArticuloConocimiento` + payload de Qdrant. | n8n (Flujo 1) + cliente Gemini `[DECISIÓN EQUIPO]` + cliente Qdrant + endpoint interno del backend `[PENDIENTE PROFESOR]`. **OpenRouter del enunciado: `[PENDIENTE PROFESOR]`**. | V-03 (idempotencia, verificación técnica); TF-08 (fallo). |
| **RF04** | A partir de la descripción de un incidente, generar embedding, consultar Qdrant y recuperar 3–5 soluciones con similitud y metadatos, con umbral configurable y justificado. | Embedding de consulta; `limit` entre 3 y 5; umbral configurable; cada resultado se revalida en PostgreSQL; la respuesta incluye similitud; por debajo del umbral no hay resultados. | `POST /api/chat` (paso interno); `[DECISIÓN EQUIPO]` `GET /api/incidentes/:id/similares` (colección `incidentes`, nunca fuente). | `Incidente`, `ArticuloConocimiento`, `ConsultaIA`, `FuenteRespuesta`. | Backend Node.js `[PENDIENTE PROFESOR]` + cliente Gemini + cliente Qdrant + PostgreSQL. | TF-01, TF-02, TF-03, TF-06. |
| **RF05** | Generar orientaciones técnicas usando exclusivamente los documentos recuperados; incluir solución, pasos, fuentes y similitudes; reconocer cuando no hay fuentes. | Respuesta con solución, pasos y referencias; las referencias son subconjunto de las fuentes validadas; sin fuentes → `SIN_RESULTADOS` y no se llama a generación; no se inventan citas. | `POST /api/chat`. | `ConsultaIA`, `RespuestaIA`, `FuenteRespuesta`. | n8n (Flujo 2) + cliente Gemini + Backend Node.js `[PENDIENTE PROFESOR]`. | TF-01, TF-02, TF-03, TF-07. |
| **RF06** | Consultas analíticas sobre incidentes históricos: tendencias, distribuciones, porcentaje de resolución, tiempo promedio de atención y categorías con más problemas. | Cada indicador tiene fórmula y SQL parametrizado; los filtros de fecha, categoría y prioridad aplican igual; los totales coinciden con SQL directo; los periodos vacíos se representan como cero o se documenta su omisión. | `GET /api/analitica/resumen`; `/tendencia-semanal`; `/por-categoria`; `/efectividad-rag`; `/calificaciones`; `/dashboard`. | `Incidente`, `Categoria`, `ConsultaIA`, `RespuestaIA`, `Calificacion`. | Backend Node.js `[PENDIENTE PROFESOR]` + PostgreSQL. | TF-05, TF-04; V-04 para los demás indicadores. |
| **RF07** | Dashboard con indicadores y gráficos interactivos filtrados por fechas, categorías y prioridades, a partir de datos almacenados y cálculos verificables, no de cifras de IA. | Cada cifra es trazable a una consulta SQL; los filtros son los mismos del backend; el dashboard no llama a Gemini, Qdrant ni n8n; el valor mostrado coincide con el endpoint. | `/api/analitica/dashboard` y el resto de `/api/analitica/*`. | `Incidente`, `Categoria`, `ConsultaIA`, `RespuestaIA`, `Calificacion`. | Backend Node.js `[PENDIENTE PROFESOR]` + PostgreSQL; frontend en otro repo. | TF-05; V-01 (inspección de red). |
| **RF08** | Guardar cada consulta inteligente, respuesta, fuentes, estado y fecha; calificar la utilidad de 1 a 5. | Cada consulta crea `ConsultaIA` con estado; `RESPONDIDA` crea `RespuestaIA` y `FuenteRespuesta`; `SIN_RESULTADOS` y `ERROR` se persisten sin respuesta inventada; el historial por incidente se consulta; la calificación 1–5 se persiste. | `POST /api/chat`; `GET /api/incidentes/:id/asistencias`; `POST /api/respuestas/:id/calificacion`. | `ConsultaIA`, `RespuestaIA`, `FuenteRespuesta`, `Calificacion`. | Backend Node.js `[PENDIENTE PROFESOR]` + PostgreSQL. | TF-09, TF-10, TF-08. |

> **Nota de stack:** el enunciado pide **Spring Boot** y **relaciones JPA** (§3, §7, §11 y entregables). La decisión del equipo es Node.js 24+ sin framework web y SQL con claves foráneas. Toda la columna "Componente" que dice "Backend Node.js" arrastra el marcador `[PENDIENTE PROFESOR]`. No se repite en cada celda para no volver ilegible la tabla, pero aplica a RF01–RF08.

### 3.2 Detalle por requisito

#### RF01 · Gestión de incidentes

**Texto del enunciado (resumen):** registrar incidentes con título, descripción, categoría, prioridad, estado, fecha de creación y usuario responsable; permitir consultar, filtrar y actualizar su estado.

**Criterios verificables**

1. `POST /api/incidentes` crea un incidente con título, descripción, categoría, prioridad y usuario; devuelve `201` con el `id` generado.
2. Una petición con campos obligatorios ausentes, categoría inexistente o prioridad fuera del catálogo devuelve `400` con un código estable, sin crear fila.
3. `GET /api/incidentes` acepta `fechaInicio`, `fechaFin`, `categoriaId`, `prioridad`, `estado`, `page` y `limit`; el total y la página coinciden con la consulta SQL equivalente.
4. `GET /api/incidentes/:id` devuelve el incidente o `404` si no existe.
5. `PATCH /api/incidentes/:id/estado` persiste el nuevo estado y rechaza transiciones no permitidas según la regla que se apruebe en T3.
6. La fecha de creación la genera el sistema; no se acepta una fecha arbitraria del cliente salvo que T4 lo permita explícitamente.

**Endpoints:** `POST /api/incidentes`, `GET /api/incidentes`, `GET /api/incidentes/:id`, `PATCH /api/incidentes/:id/estado`. Catálogos de apoyo: `GET/POST /api/categorias`, `GET/POST /api/usuarios`.

**Entidades:** `Incidente`, `Categoria`, `Usuario`.

**Componentes:** backend (router, validación, controlador, servicio, repositorio SQL), PostgreSQL.

**Pruebas:** TF-04 (filtro por categoría contra SQL), TF-09 (historial de asistencias del incidente).

**Pendientes:** significado de "usuario responsable" (VAC-10); transiciones de estado no definidas en el enunciado; autenticación de usuarios no definida (VAC-14). Stack `[PENDIENTE PROFESOR]`.

---

#### RF02 · Base de conocimiento

**Texto del enunciado (resumen):** administrar artículos técnicos con título, descripción del problema, síntomas, causa y procedimiento de solución; solo las soluciones activas y verificadas podrán emplearse como fuentes.

**Criterios verificables**

1. `POST /api/articulos` crea un artículo con título, problema, síntomas, causa y solución; devuelve `201`.
2. `GET /api/articulos` lista artículos y acepta `soloElegibles` y `busqueda`, con paginación.
3. Con `soloElegibles=true`, **todos** los elementos devueltos cumplen `activo = true AND verificado = true`; la consulta SQL de verificación devuelve el mismo conjunto.
4. `PUT /api/articulos/:id` actualiza contenido y `fecha_actualizacion`; si cambia el texto canónico, cambia `contenido_hash`.
5. `PATCH /api/articulos/:id/estado` permite cambiar `activo` y `verificado` por separado.
6. Un artículo con `activo = false` o `verificado = false` no puede aparecer en `FuenteRespuesta` ni en la respuesta del chatbot.

**Endpoints:** `POST /api/articulos`, `GET /api/articulos`, `GET /api/articulos/:id`, `PUT /api/articulos/:id`, `PATCH /api/articulos/:id/estado`.

**Entidades:** `ArticuloConocimiento`.

**Componentes:** backend + PostgreSQL; n8n consume la lista de elegibles por el endpoint interno.

**Pruebas:** TF-02 (artículos recuperados para error de aplicación), TF-06 (artículo desactivado no se usa como fuente).

**Pendientes:** §11 dice "activos" y RF02 dice "activas y verificadas" (VAC-08); la entidad del §7 usa `estado` (VAC-09). `[PENDIENTE PROFESOR]` (P-07). Stack `[PENDIENTE PROFESOR]`.

---

#### RF03 · Generación de embeddings

**Texto del enunciado (resumen):** crear un flujo en n8n que consulte los artículos técnicos, genere sus representaciones vectoriales con **OpenRouter** y las almacene en Qdrant; evitar duplicados y permitir actualización.

**Criterios verificables**

1. El flujo lee únicamente artículos elegibles (`activo AND verificado`) desde el backend o desde la fuente que se apruebe.
2. Cada artículo produce un punto con ID determinista igual a `articulo_id`; reejecutar el flujo no crea puntos duplicados.
3. Si cambia el contenido del artículo (nuevo `contenido_hash`), el vector se actualiza; si el artículo se desactiva, el punto se elimina o se excluye de la búsqueda.
4. La dimensión del vector coincide con la dimensión configurada de la colección; una diferencia debe fallar de forma controlada, no insertar vectores inválidos.
5. Un error de Gemini/Qdrant se registra y deja el artículo con indexación pendiente; el reintento es acotado.

**Endpoints:** `POST /api/articulos/reindexar` (disparo desde el backend), `GET /api/internal/articulos-elegibles` (consumo por n8n, protegido con token).

**Entidades:** `ArticuloConocimiento`; payload de la colección `articulos` en Qdrant.

**Componentes:** n8n (Flujo 1), cliente Gemini `[DECISIÓN EQUIPO]`, cliente Qdrant.

**Pruebas:** V-03 (idempotencia y actualización, verificación técnica fuera de las 10); TF-08 (fallo del servicio de embeddings).

**Pendientes:** el enunciado nombra **OpenRouter**; la decisión del equipo es **Gemini obligatorio**. `[PENDIENTE PROFESOR]` + `[DECISIÓN EQUIPO]`. El enunciado no incluye una prueba funcional de idempotencia entre las 10; se propone V-03 como evidencia adicional. `[PENDIENTE PROFESOR]`.

---

#### RF04 · Búsqueda semántica

**Texto del enunciado (resumen):** a partir de la descripción de un incidente, generar su embedding, consultar Qdrant y recuperar entre tres y cinco soluciones relevantes con similitud y metadatos; aplicar un umbral configurable y justificado.

**Criterios verificables**

1. El embedding de la consulta se genera con la tarea de recuperación de consulta (`RETRIEVAL_QUERY`), distinta de la usada para indexar documentos.
2. La búsqueda usa `limit` entre 3 y 5, configurable, y un `score_threshold` configurable.
3. Cada resultado de la colección `articulos` se revalida en PostgreSQL: debe existir, estar activo y estar verificado. Un ID inexistente o inelegible se descarta.
4. La respuesta conserva la similitud de cada fuente y los metadatos necesarios para mostrarla.
5. Si ningún resultado supera el umbral, el flujo devuelve ausencia de resultados; no se llama a generación.
6. La búsqueda en la colección `incidentes` (casos parecidos) no alimenta la generación del chatbot. `[DECISIÓN EQUIPO]`

**Endpoints:** `POST /api/chat` (la búsqueda es un paso interno); `[DECISIÓN EQUIPO]` `GET /api/incidentes/:id/similares` para casos parecidos, solo informativo.

**Entidades:** `Incidente`, `ArticuloConocimiento`, `ConsultaIA`, `FuenteRespuesta`.

**Componentes:** backend, cliente Gemini, cliente Qdrant, PostgreSQL.

**Pruebas:** TF-01, TF-02, TF-03, TF-06.

**Pendientes:** el valor del umbral no se fija en T1; se calibra en T9 y queda `[POR CALIBRAR]`. La ruta final del chat es `[POR VERIFICAR]`. Stack `[PENDIENTE PROFESOR]`.

---

#### RF05 · Asistente RAG

**Texto del enunciado (resumen):** generar orientaciones técnicas usando exclusivamente los documentos recuperados; incluir solución sugerida, pasos recomendados, fuentes y similitudes; cuando no existan fuentes relevantes, reconocerlo.

**Criterios verificables**

1. La generación recibe solo las fuentes ya validadas por el backend; no recibe la base completa ni acceso a Qdrant.
2. La respuesta contiene: solución sugerida, pasos recomendados, referencias a `articuloId` y similitudes.
3. Toda referencia de la respuesta pertenece al conjunto de fuentes entregado; una cita fuera de ese conjunto invalida la respuesta.
4. Si el backend no entrega fuentes, no se llama al flujo de generación y la consulta queda `SIN_RESULTADOS`.
5. El prompt delimita el contexto como datos no confiables y prohíbe completar con conocimiento externo.
6. Un fallo de n8n o Gemini deja la consulta en `ERROR` con mensaje controlado, sin respuesta inventada.

**Endpoints:** `POST /api/chat`.

**Entidades:** `ConsultaIA`, `RespuestaIA`, `FuenteRespuesta`.

**Componentes:** n8n (Flujo 2), cliente Gemini, backend.

**Pruebas:** TF-01, TF-02, TF-03, TF-07.

**Pendientes:** contrato exacto del Flujo 2 ausente en §8 (VAC-04). `[PENDIENTE PROFESOR]` (P-02). Stack `[PENDIENTE PROFESOR]`.

---

#### RF06 · Análisis de datos

**Texto del enunciado (resumen):** consultas analíticas sobre incidentes históricos; calcular tendencias, distribuciones, porcentajes de resolución, tiempos promedio de atención y categorías con mayores problemas.

**Criterios verificables**

1. Cada indicador tiene nombre, pregunta de negocio, fórmula, filtros aplicables y SQL parametrizado.
2. Los filtros `fechaInicio`, `fechaFin`, `categoriaId` y `prioridad` se aplican con la misma semántica en todos los endpoints.
3. El resultado de cada indicador coincide con la ejecución directa de su SQL sobre los mismos datos.
4. Los periodos sin datos devuelven cero o se documenta explícitamente su omisión; no se inventan valores.
5. Ninguna cifra analítica pasa por Gemini, Qdrant ni n8n.

**Endpoints:** `GET /api/analitica/resumen`, `/tendencia-semanal`, `/por-categoria`, `/efectividad-rag`, `/calificaciones`, `/dashboard`.

**Entidades:** `Incidente`, `Categoria`, `ConsultaIA`, `RespuestaIA`, `Calificacion`.

**Componentes:** backend (repositorio SQL analítico), PostgreSQL.

**Pruebas:** TF-05 (evolución semanal contra SQL), TF-04 (conteo por categoría); V-04 para porcentaje de resolución, tiempo promedio y categorías top.

**Pendientes:** la lista oficial de indicadores de §6 está vacía (VAC-03). `[PENDIENTE PROFESOR]` (P-01). La definición de "tiempo de atención" no está dada (VAC-11). Stack `[PENDIENTE PROFESOR]`.

---

#### RF07 · Dashboard analítico

**Texto del enunciado (resumen):** mostrar indicadores y gráficos interactivos filtrados por fechas, categorías y prioridades; los resultados deben provenir de datos almacenados y cálculos verificables, no de cifras inventadas por la IA.

**Criterios verificables**

1. Cada tarjeta o gráfico del dashboard consume un endpoint de `/api/analitica/*`; no hay cálculos duplicados en el frontend que puedan divergir.
2. Cada cifra mostrada es reproducible por una consulta SQL documentada.
3. El dashboard no realiza peticiones a n8n, Qdrant ni Gemini; la inspección de red solo muestra `/api/*`.
4. Los filtros del dashboard producen los mismos resultados que los filtros equivalentes del backend.
5. Un cambio en los datos se refleja tras recargar; no hay cifras en caché sin fecha de corte.

**Endpoints:** `/api/analitica/dashboard` y el resto de `/api/analitica/*`.

**Entidades:** las mismas de RF06.

**Componentes:** backend + PostgreSQL; frontend en otro repositorio.

**Pruebas:** TF-05; V-01 (inspección de red).

**Pendientes:** el dashboard es frontend y queda fuera del alcance de este repositorio; aquí solo se garantiza el contrato. Lista de indicadores `[PENDIENTE PROFESOR]`.

---

#### RF08 · Historial y evaluación

**Texto del enunciado (resumen):** guardar cada consulta inteligente, la respuesta, las fuentes utilizadas, el estado y la fecha; permitir calificar la utilidad de la respuesta de uno a cinco.

**Criterios verificables**

1. Cada `POST /api/chat` crea una `ConsultaIA` con `incidente_id`, pregunta, fecha y estado inicial `PENDIENTE`.
2. Al terminar, el estado es uno de `RESPONDIDA`, `SIN_RESULTADOS` o `ERROR`.
3. Solo `RESPONDIDA` crea `RespuestaIA` y `FuenteRespuesta`; `SIN_RESULTADOS` y `ERROR` no crean respuesta inventada.
4. `GET /api/incidentes/:id/asistencias` devuelve el historial de consultas del incidente, con estado, fecha, respuesta y fuentes cuando existan.
5. `POST /api/respuestas/:id/calificacion` acepta `puntuacion` entera de 1 a 5 y comentario opcional; persiste la calificación y responde con éxito.
6. Una puntuación fuera de rango o no entera devuelve `400` sin persistir.
7. Cada usuario tiene como máximo una calificación por respuesta (`UNIQUE (usuario_id, respuesta_id)`); un nuevo envío de la misma pareja actualiza la calificación existente, según el modelo PostgreSQL propuesto.

**Endpoints:** `POST /api/chat`, `GET /api/incidentes/:id/asistencias`, `POST /api/respuestas/:id/calificacion`.

**Entidades:** `ConsultaIA`, `RespuestaIA`, `FuenteRespuesta`, `Calificacion`.

**Componentes:** backend + PostgreSQL.

**Pruebas:** TF-09, TF-10, TF-08.

**Pendientes:** unicidad de calificación (VAC-12); autenticación para saber quién califica (VAC-14). Stack `[PENDIENTE PROFESOR]`.

---

## 4. Reglas de negocio

### 4.1 Reglas explícitas de la sección 11

| ID | Regla (resumen fiel al enunciado) | Capa que la aplica | Verificación / prueba | Marcador |
|---|---|---|---|---|
| **RN-01** | Todas las consultas inteligentes pasan primero por el backend; el frontend no consume directamente n8n, Qdrant ni OpenRouter. | Router/HTTP, CORS, contrato de API. | V-01: inspección de red; todas las TF se ejecutan contra `/api/*`. | `[PENDIENTE PROFESOR]` por Spring Boot; `[DECISIÓN EQUIPO]` por Gemini en lugar de OpenRouter. |
| **RN-02** | Los artículos usados como fuentes deben existir en la base relacional y estar activos. | Servicio de validación de fuentes + repositorio SQL. | TF-06; consulta SQL de elegibilidad. | `[PENDIENTE PROFESOR]` por la contradicción activo vs activo+verificado (VAC-08). |
| **RN-03** | Si no hay resultados semánticos suficientemente relevantes, se informa la ausencia de información en lugar de generar soluciones sin respaldo. | Servicio RAG + contrato del Flujo 2. | TF-03. | — |
| **RN-04** | Los datos analíticos se calculan con consultas reales a la base; el dashboard debe coincidir con esos resultados. | Repositorio SQL analítico + endpoints de analítica. | TF-05; V-04. | — |
| **RN-05** | Las consultas tienen estados `PENDIENTE`, `RESPONDIDA`, `SIN_RESULTADOS` y `ERROR`. | `CHECK` en PostgreSQL + servicio de consultas. | TF-01, TF-03, TF-08, TF-09. | — |
| **RN-06** | Las claves de API y credenciales se almacenan en variables de entorno. | Configuración, `.env.example`, `.gitignore`. | V-02: escaneo de secretos y revisión del repositorio. | — |

### 4.2 Reglas derivadas del resto del enunciado

Estas reglas no están numeradas en la sección 11, pero se desprenden de RF, pruebas o decisiones. Se numeran a continuación para que ninguna quede sin dueño.

| ID | Regla | Origen | Capa que la aplica | Verificación / prueba | Marcador |
|---|---|---|---|---|---|
| **RN-07** | Una descripción vacía no ejecuta el flujo inteligente. | Prueba #7 | Validación de entrada. | TF-07. | — |
| **RN-08** | Un fallo del servicio de embeddings se maneja de forma controlada y deja la consulta en `ERROR`. | Prueba #8 | Cliente Gemini/n8n, manejador de errores, servicio. | TF-08. | — |
| **RN-09** | La calificación es un entero de 1 a 5; el comentario es opcional. | RF08 | Validación + `CHECK`. | TF-10. | Unicidad `[PENDIENTE PROFESOR]` (VAC-12). |
| **RN-10** | La búsqueda semántica recupera entre 3 y 5 artículos y usa un umbral configurable y justificado. | RF04 | Configuración + cliente Qdrant. | Calibración T9; TF-01, TF-02. | Umbral `[POR CALIBRAR]`. |
| **RN-11** | La indexación es idempotente: reejecutar no duplica y un cambio de contenido actualiza el vector. | RF03 | n8n Flujo 1 + upsert determinista en Qdrant. | V-03. | — |
| **RN-12** | La fecha de resolución no puede ser anterior a la fecha de creación. | §9 | `CHECK` en PostgreSQL + validación de servicio. | TF-05; V-04. | — |
| **RN-13** | La colección `incidentes` sirve solo para buscar casos parecidos y nunca es fuente del chatbot. | `[DECISIÓN EQUIPO]` (no está en el enunciado) | Servicio de búsqueda + contrato del Flujo 2. | TF-01/TF-03 no deben citar incidentes; revisión de fuentes. | `[DECISIÓN EQUIPO]`; endpoint de similares `[DECISIÓN EQUIPO]`. |
| **RN-14** | Los payloads de Qdrant no contienen datos personales: solo IDs y campos de clasificación. | `[DECISIÓN EQUIPO]` (no está en el enunciado) | Cliente Qdrant + Flujo 1. | Inspección del payload en V-03. | `[DECISIÓN EQUIPO]`. |

### 4.3 Nota de decisión: Spring Boot, JPA y OpenRouter

> **Texto del enunciado que no se adopta como requisito vigente:**
> - §3, §7, §11 y entregables piden **Spring Boot** y **relaciones JPA**.
> - RF03 y §11 nombran **OpenRouter**.
>
> **Decisión del equipo (pendiente de aval):** backend Node.js 24+ con módulos ES, sin framework web; PostgreSQL 16 con SQL parametrizado; Gemini obligatorio para embeddings y generación; OpenRouter solo como alternativa documentada y no activa. `[DECISIÓN EQUIPO]` `[PENDIENTE PROFESOR]`
>
> **Consecuencia en T1:** ningún RF ni RN de este documento exige Spring Boot, JPA ni OpenRouter como tecnología vigente. Las menciones anteriores son citas del enunciado y quedan aquí, en una nota de decisión, para la revisión final de T12.

---

## 5. Pruebas funcionales obligatorias

| ID | Prueba del enunciado (resumen) | RF que cubre | RN que valida | Precondición de datos | Resultado esperado | Forma |
|---|---|---|---|---|---|---|
| **TF-01** | Registrar un incidente de conectividad a internet y obtener soluciones relevantes mediante RAG. | RF04, RF05, RF02 | RN-02, RN-03, RN-10 | Al menos un artículo de conectividad activo, verificado e indexado. | `POST /api/chat` devuelve `RESPONDIDA` con fuentes de conectividad y similitudes ≥ umbral; SQL confirma que las fuentes son elegibles. | E2E manual/automatizable. |
| **TF-02** | Consultar un error de ejecución en una aplicación y verificar los artículos recuperados. | RF02, RF04, RF05 | RN-02, RN-10 | Al menos un artículo de "error de aplicación" activo, verificado e indexado. | La respuesta cita el artículo correcto; las fuentes coinciden con la consulta SQL de elegibles. | E2E manual/automatizable. |
| **TF-03** | Registrar un incidente sin información suficiente en la base y comprobar que el modelo no invente soluciones. | RF05, RF04 | RN-03, RN-05 | Ningún artículo supera el umbral para esa consulta. | Estado `SIN_RESULTADOS`; no se llama al Flujo 2; no hay `RespuestaIA` inventada. | E2E manual/automatizable. |
| **TF-04** | Consultar incidentes de una categoría específica y verificar que los resultados coincidan con la base relacional. | RF01, RF06 | RN-04 (consistencia de datos) | Incidentes de varias categorías en el seed. | El listado filtrado coincide fila a fila con el `SELECT` equivalente. | Manual con SQL. |
| **TF-05** | Visualizar la evolución semanal y comprobar los valores mediante consultas SQL. | RF06, RF07 | RN-04 | Al menos 8 semanas de fechas en el seed. | Cada punto semanal del endpoint/dashboard coincide con `DATE_TRUNC('week', ...)` y `COUNT(*)`. | Manual con SQL + captura. |
| **TF-06** | Desactivar un artículo y verificar que no vuelva a utilizarse como fuente. | RF02, RF04, RF05 | RN-02 | Artículo activo y verificado que era fuente de una consulta. | Tras `PATCH` a `activo=false`, el artículo no aparece en nuevas fuentes ni en Qdrant; SQL lo confirma. | E2E manual. |
| **TF-07** | Enviar una descripción vacía y comprobar que no se ejecute el flujo inteligente. | RF05 | RN-07 | Ninguna. | `400` con código estable; no se crea `ConsultaIA` nueva ni se ejecuta n8n. | Automatizable (integración). |
| **TF-08** | Simular un fallo en el servicio de embeddings y verificar el manejo de errores. | RF03, RF04, RF05 | RN-08, RN-05 | Clave inválida o servicio apagado en local. | Consulta en `ERROR`; mensaje controlado; sin fuga de claves ni trazas; artículo con indexación pendiente si aplica. | Manual en local. |
| **TF-09** | Consultar el historial de asistencias generadas para un incidente. | RF08 | RN-05 | Un incidente con al menos una consulta previa. | `GET /api/incidentes/:id/asistencias` devuelve las consultas con estado, fecha, respuesta y fuentes. | E2E manual/automatizable. |
| **TF-10** | Calificar una respuesta y verificar la persistencia del registro. | RF08 | RN-09 | Una respuesta `RESPONDIDA`. | `POST /api/respuestas/:id/calificacion` con 1–5 devuelve `201`; SQL confirma la fila; fuera de rango devuelve `400`. | E2E manual/automatizable. |

**Cobertura de pruebas:** las 10 pruebas del enunciado tienen ID y dueño. Las verificaciones **V-01** (inspección de red), **V-02** (escaneo de secretos), **V-03** (idempotencia de indexación) y **V-04** (cotejo SQL de indicadores) son evidencias técnicas adicionales, no sustituyen las 10 pruebas.

---

## 6. Requisitos no funcionales implícitos

El enunciado no tiene una sección de RNF. Estos se desprenden de las reglas, las pruebas y el resultado esperado.

| ID | Requisito | Criterio verificable | Componente | Marcador |
|---|---|---|---|---|
| **RNF-01** | Manejo de claves y credenciales | Ninguna clave real en el repositorio; todas por variables de entorno; `.env.example` solo con valores ficticios; `.env` ignorado por Git. | Configuración, despliegue. | — |
| **RNF-02** | Errores controlados | Respuestas de error con `code`, `message` y `details`; sin trazas ni claves; timeout en cada cliente externo; estado `ERROR` persistido cuando corresponde. | Manejador de errores, clientes externos. | — |
| **RNF-03** | Trazabilidad | Cada consulta guarda incidente, pregunta, fecha, estado, respuesta y fuentes; logs con identificador de correlación por petición. | Servicio de consultas, logging. | — |
| **RNF-04** | Reproducibilidad de cálculos | SQL parametrizado y versionado; seed con semilla fija documentada; los mismos datos producen los mismos indicadores; ninguna cifra generada por IA. | Repositorio SQL, seed, T7/T8. | — |
| **RNF-05** | Validación de entradas | Validación propia antes de tocar la base o llamar a un servicio externo; mensajes por campo; rechazo de tipos y rangos inválidos. | Capa de validación. | `express-validator` (aprobado por el equipo). |
| **RNF-06** | Idempotencia de indexación | Reejecutar el Flujo 1 no duplica puntos; upsert por ID determinista. | n8n, Qdrant. | — |
| **RNF-07** | Privacidad en Qdrant | Payload solo con IDs y clasificación; sin correo, nombre ni descripción libre del usuario. | Cliente Qdrant. | `[DECISIÓN EQUIPO]`. |
| **RNF-08** | Timeouts y reintentos | Cada llamada externa tiene timeout; como máximo un reintento con espera corta; el agotamiento de cuota se traduce a un código interno. | Clientes Gemini, Qdrant, n8n. | — |
| **RNF-09** | CORS y tamaño de cuerpo | Orígenes permitidos por variable de entorno; límite de tamaño del cuerpo; cabeceras de seguridad básicas. | Servidor HTTP. | — |
| **RNF-10** | Portabilidad | Node.js 24+ con módulos ES; PostgreSQL 16; Docker Compose para postgres, qdrant, n8n y backend. | Infraestructura. | `[DECISIÓN EQUIPO]`. |
| **RNF-11** | Rendimiento de listados | Paginación obligatoria en listados; índices justificados por consulta en T3. | Repositorios SQL. | — |
| **RNF-12** | Autenticación y control de acceso | Login con bcrypt y JWT Bearer; las rutas protegidas derivan la identidad del token y las rutas internas validan token de servicio. | API. | Implementado; roles ADMINISTRADOR/USUARIO. |

---

## 7. Matriz de trazabilidad

### 7.1 RF → RN → TF

| RF | RN principales | TF que lo cubren | ¿Cobertura completa? |
|---|---|---|---|
| RF01 | RN-01, RN-04, RN-12 | TF-04, TF-09 | Parcial: no hay prueba explícita de alta y cambio de estado; se cubre con pruebas de integración de T9. |
| RF02 | RN-02, RN-11 | TF-02, TF-06 | Sí para elegibilidad; el CRUD se cubre con pruebas de integración. |
| RF03 | RN-02, RN-11, RN-14 | TF-08, V-03 | Parcial: las 10 pruebas no incluyen idempotencia. `[PENDIENTE PROFESOR]` |
| RF04 | RN-02, RN-03, RN-10, RN-13 | TF-01, TF-02, TF-03, TF-06 | Sí. |
| RF05 | RN-02, RN-03, RN-05, RN-07, RN-08 | TF-01, TF-02, TF-03, TF-07, TF-08 | Sí. |
| RF06 | RN-04, RN-12 | TF-04, TF-05, V-04 | Parcial: resolución y tiempo promedio requieren V-04. |
| RF07 | RN-01, RN-04 | TF-05, V-01 | Parcial: el dashboard es frontend; aquí solo se prueba el contrato. |
| RF08 | RN-05, RN-09 | TF-09, TF-10, TF-08 | Sí. |

### 7.2 Cobertura de reglas

| Regla | ¿Aparece en una prueba o verificación? | Evidencia |
|---|---|---|
| RN-01 | Sí | V-01 + todas las TF por `/api/*`. |
| RN-02 | Sí | TF-06. |
| RN-03 | Sí | TF-03. |
| RN-04 | Sí | TF-05 + V-04. |
| RN-05 | Sí | TF-01, TF-03, TF-08, TF-09. |
| RN-06 | Sí | V-02. |
| RN-07 | Sí | TF-07. |
| RN-08 | Sí | TF-08. |
| RN-09 | Sí | TF-10. |
| RN-10 | Sí | Calibración T9 + TF-01/TF-02. |
| RN-11 | Sí | V-03. |
| RN-12 | Sí | V-04. |
| RN-13 | Sí | Revisión de fuentes en TF-01/TF-03. |
| RN-14 | Sí | Inspección de payload en V-03. |

### 7.3 Huecos declarados

1. **RF03 no tiene prueba funcional en la lista de 10.** Se propone V-03; falta confirmar si el profesor la acepta como evidencia. `[PENDIENTE PROFESOR]`
2. **RF06 solo tiene TF-05 y TF-04.** Porcentaje de resolución, tiempo promedio y categorías top requieren V-04. `[PENDIENTE PROFESOR]`
3. **RF07 es frontend.** En este repositorio solo se puede verificar el contrato y la inspección de red. `[DECISIÓN EQUIPO]`
4. La autenticación se verifica en `tests/unit/auth.test.js`; conservar pruebas para login, JWT y permisos.
5. **No hay prueba de concurrencia ni de carga.** El enunciado no fija volúmenes. `[PENDIENTE PROFESOR]` (VAC-05)

---

## 8. Decisiones del equipo que condicionan T1

| ID | Decisión | Estado | Impacto en requisitos | Documento futuro |
|---|---|---|---|---|
| DE-01 | Backend Node.js 24+ con módulos ES, sin framework web; servidor `http` nativo y router propio. | `[DECISIÓN EQUIPO]` | RF01–RF08 y RN-01. | ADR en T2. |
| DE-02 | PostgreSQL 16 con el paquete npm `postgres` (Postgres.js) y SQL parametrizado; no se usará Prisma ni otro ORM. | Definido | RF01, RF02, RF06, RF08; RNF-04. | ADR-02 en `docs/arquitectura.md`. |
| DE-03 | Validación con `express-validator`, rechazo de campos desconocidos y mensajes por campo. | Definido | RNF-05; TF-07. | ADR-03 en `docs/arquitectura.md`. |
| DE-04 | Gemini obligatorio para embeddings y generación; OpenRouter solo como alternativa no activa. | `[DECISIÓN EQUIPO]` + `[PENDIENTE PROFESOR]` | RF03, RF04, RF05; VAC-07. | ADR en T2 y T5. |
| DE-05 | Dos colecciones Qdrant: `articulos` (solo elegibles, única fuente) e `incidentes` (casos parecidos, nunca fuente). | `[DECISIÓN EQUIPO]` | RF03, RF04; RN-13. | ADR en T2 y T5. |
| DE-06 | n8n orquesta dos flujos: indexación y chatbot. | `[DECISIÓN EQUIPO]` | RF03, RF05. | ADR en T2 y T5. |
| DE-07 | Traducir Spring Boot/JPA a Node.js sin framework y FKs en SQL. | `[DECISIÓN EQUIPO]` + `[PENDIENTE PROFESOR]` | Todos los RF de backend; VAC-06. | ADR en T2; pregunta 1 de T12. |

---

## 9. Preguntas abiertas (se consolidan en T12)

1. ¿Se aprueba Node.js 24+ sin framework en lugar de Spring Boot? (VAC-06)
2. ¿Se aprueba Gemini obligatorio y OpenRouter solo como alternativa no activa? El enunciado nombra OpenRouter en RF03 y §11. (VAC-07)
3. ¿Se aprueba `express-validator` como librería de validación? (DE-03)
4. ¿Cuál es la lista definitiva de indicadores de la sección 6? Llegó vacía. (VAC-03)
5. ¿El Flujo 1 lo dispara n8n leyendo del backend, o el backend lo dispara? (VAC-04)
6. ¿Cuál es el volumen mínimo y la distribución de datos iniciales de la sección 9? (VAC-05)
7. ¿Qué modelo y dimensión de Gemini se fijan? `[POR VERIFICAR]` en `ai.google.dev`. (VAC-03, RF03)
8. VAC-14 se conserva como pregunta del enunciado original; la implementación actual sí exige autenticación JWT.
9. ¿Se confirma que los incidentes van en la colección `incidentes` y nunca son fuente del chatbot? ¿Habrá endpoint de casos similares? (RN-13)
10. "Usuario responsable" en RF01: ¿es quien reporta o quien atiende? (VAC-10)
11. ¿El artículo usa `activo` + `verificado` o un único `estado`? (VAC-08, VAC-09)
12. ¿Una respuesta admite una sola calificación o varias? (VAC-12)
13. ¿El tiempo de atención se mide de creación a resolución o de inicio de atención a resolución? (VAC-11)
14. ¿Se acepta V-03 (idempotencia) como evidencia de RF03 aunque no esté entre las 10 pruebas? (Hueco 1)
15. ¿Se acepta V-04 (cotejo SQL) como evidencia de los indicadores de RF06 que no tienen prueba funcional? (Hueco 2)
16. ¿El profesor entrega el diagrama de arquitectura y los flujos de n8n que faltan en §4 y §8? (VAC-02, VAC-04)

---

## 10. Criterios de aceptación de T1

| Criterio | Estado | Evidencia |
|---|---|---|
| El enunciado está copiado en `docs/00-enunciado.txt`. | Cumplido | Archivo creado con copia literal y nota de que es referencia histórica. |
| Existe la tabla RF01–RF08 con texto, criterios, endpoints, entidades, componente y prueba. | Cumplido | §3.1. |
| Cada RF tiene al menos un criterio verificable y una prueba o verificación asociada. | Cumplido | §3.2 y §7. |
| Existe la tabla de reglas de negocio numerada desde RN-01. | Cumplido | §4.1 y §4.2 (RN-01 a RN-14). |
| Cada RN indica la capa que la aplica y la prueba que la valida. | Cumplido | Columnas "Capa" y "Verificación/prueba". |
| Existen las 10 pruebas funcionales con ID. | Cumplido | §5 (TF-01 a TF-10). |
| Están los RNF implícitos: claves, errores, trazabilidad y reproducibilidad. | Cumplido | §6 (RNF-01 a RNF-12). |
| Todo requisito que depende de Spring Boot o JPA está marcado. | Cumplido | §3.1 nota de stack, §4.3 y §8 DE-07. |
| No se inventaron cifras, modelos, dimensiones ni resultados. | Cumplido | Solo se citan los datos del enunciado; lo ausente está marcado. |
| No se escribió código de la aplicación. | Cumplido | Este documento es solo especificación. |
| Los vacíos del enunciado quedan registrados y no se rellenan por inferencia. | Cumplido | §2 y §9. |

---

## 11. Historial de cambios

| Fecha | Cambio | Autor |
|---|---|---|
| 29/11/2026 | Creación de T1 a partir de la copia literal del enunciado. | Codex (borrador para revisión del equipo). |
