# Plan Maestro del Proyecto (Marco ROCAV)

Este documento concentra la planificación completa, trazable y verificable de **Next Support** siguiendo el marco **ROCAV** (Rol, Objetivo, Contexto, Ajuste, Validación).

---

## 1. Resumen ejecutivo

El proyecto **Next Support** desarrollará una aplicación web para centralizar incidentes tecnológicos, analizar su comportamiento histórico mediante SQL y asistir a técnicos con búsqueda semántica (Qdrant) y generación RAG (Google Gemini) orquestada en n8n. Toda petición inteligente pasará obligatoriamente por Spring Boot, manteniendo la base relacional (PostgreSQL o MySQL) como única fuente de verdad y prohibiendo el acceso directo del frontend a servicios de IA. El plan se estructura en 7 etapas progresivas (Etapa 0 a Etapa 6) con ramas independientes, entregas parciales verificables, módulo analítico central y cobertura total de los requerimientos RF01–RF08 y las 10 pruebas funcionales obligatorias.

---

## 2. Inconsistencias y pendientes detectados en la especificación

Antes de iniciar la codificación de consultas analíticas, flujos detallados o seeds definitivos, el equipo debe confirmar con el profesor los siguientes puntos:

| ID | Punto detectado | Estado | Impacto | Acción requerida |
|---|---|---|---|---|
| **P-01** | **Lista oficial de indicadores (Sección 6 / C.6)** llegó incompleta. | `[PENDIENTE]` | Alto (módulo central RF06/RF07) | Solicitar lista definitiva al profesor. Mientras tanto, usar los 7 indicadores base propuestos en [database/README.md](../../database/README.md). |
| **P-02** | **Detalle exacto de los flujos n8n (Sección 8 / C.8)** llegó incompleto. | `[PENDIENTE]` | Alto (Flujos 1 y 2) | Confirmar si n8n consulta la BD relacional directamente o vía endpoint interno de Spring Boot para validar artículos activos. |
| **P-03** | **Lista mínima de datos iniciales (Sección 9 / C.11)** llegó incompleta. | `[PENDIENTE]` | Medio (seeds y analítica) | Confirmar volumen mínimo exigido por categoría/semana. Se sugiere mínimo 30–50 incidentes y 12–15 artículos cubriendo todos los estados. |
| **P-04** | **Motor relacional abierto (PostgreSQL vs MySQL)**. | `[PENDIENTE]` | Medio (DDL, dialecto SQL analítico) | Elegir uno solo en Etapa 0 (se recomienda **PostgreSQL** por funciones de fecha `DATE_TRUNC` e integración estándar con n8n). |
| **P-05** | **Sustitución OpenRouter → Google Gemini**. | `[REEMPLAZADO]` | Alto (n8n, `.env`, Qdrant) | Asegurar que ningún diagrama, `.env.example` o flujo JSON conserve referencias a `OPENROUTER_API_KEY` o modelos de OpenRouter. |
| **P-06** | **Modelos vigentes y dimensión exacta de Gemini**. | `[POR VERIFICAR]` | Crítico (colección Qdrant) | Verificar en la documentación oficial de Google AI for Developers (`ai.google.dev`) los nombres vigentes (ej. `gemini-embedding-001` y `gemini-2.5-flash`) y la dimensión de salida configurada antes de crear la colección en Qdrant. |
| **P-07** | **Regla de verificación de artículos (RF02 vs C.7)**. | `[ACLARACIÓN]` | Medio (modelo `ArticuloConocimiento`) | C.7 menciona `estado` y RF02 exige que solo artículos **activos y verificados** sean fuente. Incluir tanto `activo` (boolean) como `verificado` (boolean) o un enum claro que represente ambos criterios. |

---

## 3. Etapas del proyecto

> **Regla de trabajo:** Ninguna etapa se cierra sin ejecutar sus pruebas asociadas, registrar evidencia y actualizar `AI_USAGE.md`.

### Etapa 0 — Arranque, entorno, gobernanza Git y resolución de pendientes
- **Objetivo:** Establecer la infraestructura base, convenciones Git, variables de entorno y confirmar los puntos `[PENDIENTE]` antes de diseñar el esquema final.
- **Dependencias:** Ninguna.
- **Tareas:**
  1. Confirmar motor relacional (PostgreSQL o MySQL), lista de indicadores de Sección 6 y volumen mínimo de datos iniciales.
  2. Verificar en `ai.google.dev` modelos vigentes de Gemini y fijar la dimensión del vector para Qdrant.
  3. Inicializar repositorio con `main` y `develop`, `.gitignore`, `.env.example` (sin secretos) y `AI_USAGE.md` inicial.
  4. Levantar stack base con Docker Compose (BD relacional, Qdrant, n8n) y comprobar comunicación entre contenedores.
  5. Elaborar borradores iniciales de diagrama de arquitectura y diagrama ER.
- **Rama sugerida:** `chore/etapa-0-infra-base`, `docs/etapa-0-diagramas`
- **Entregables:** `.env.example`, `docker-compose.yml` base, `AI_USAGE.md` (v0), diagramas ER y arquitectura v1.
- **Criterios de validación:** `docker compose up` levanta los servicios saludables; no existen credenciales reales versionadas; `develop` protegido con al menos 1 PR documentado.
- **Pruebas asociadas:** Smoke test de conectividad hacia BD, Qdrant (`GET /collections`) y panel n8n.

### Etapa 1 — Modelo de datos relacional y datos sintéticos iniciales
- **Objetivo:** Implementar el esquema relacional completo en BD y entidades JPA en Spring Boot con integridad referencial e índices justificados.
- **Dependencias:** Etapa 0 (motor BD confirmado).
- **Tareas:**
  1. Escribir script SQL de creación de tablas (`usuarios`, `categorias`, `incidentes`, `articulos_conocimiento`, `consultas_ia`, `respuestas_ia`, `fuentes_respuesta`, `calificaciones`).
  2. Definir FKs, restricciones (`CHECK`, `NOT NULL`, `UNIQUE`) e índices justificados (ver [database/README.md](../../database/README.md)).
  3. Crear dataset sintético SQL coherente en fechas (`fecha_resolucion >= fecha_creacion`), categorías, prioridades y estados.
  4. Mapear entidades JPA y repositorios en Spring Boot validando arranque sin errores de esquema.
- **Rama sugerida:** `feat/etapa-1-modelo-datos`, `feat/etapa-1-seed-sql`
- **Entregables:** Script SQL DDL + DML inicial, entidades JPA, diagrama ER actualizado.
- **Criterios de validación:** El script ejecuta limpio desde cero; 100% de registros respetan FKs; existen incidentes distribuidos en varias semanas para alimentar el dashboard.
- **Pruebas asociadas:** Consultas de conteo e integridad en BD; verificación de mapeo JPA al iniciar Spring Boot.

### Etapa 2 — API REST Core: Incidentes (RF01) y Base de Conocimiento (RF02)
- **Objetivo:** Exponer CRUD/filtros de incidentes y artículos de conocimiento desde Spring Boot con DTOs, validaciones y manejo centralizado de errores.
- **Dependencias:** Etapa 1.
- **Tareas:**
  1. Implementar endpoints de incidentes (crear, listar con filtros por fecha/categoría/prioridad/estado, consultar detalle, actualizar estado y registrar fecha de resolución).
  2. Implementar endpoints de artículos de conocimiento (crear, editar, verificar, activar/desactivar).
  3. Documentar contratos en Swagger/OpenAPI y crear colección Postman.
- **Rama sugerida:** `feat/etapa-2-api-incidentes`, `feat/etapa-2-api-conocimiento`
- **Entregables:** Controladores, servicios y DTOs de RF01–RF02; colección Postman / Swagger.
- **Criterios de validación:** Filtros de incidentes coinciden exactamente con consultas SQL directas; artículos desactivados quedan marcados en BD y excluidos de consultas activas.
- **Pruebas asociadas:** **Prueba Funcional #4** (filtrar incidentes por categoría y contrastar con BD), tests unitarios de validaciones DTO.

### Etapa 3 — Indexación vectorial en n8n con Gemini y Qdrant (RF03)
- **Objetivo:** Construir el **Flujo 1 de n8n** para indexar artículos activos y verificados en Qdrant evitando duplicados y soportando actualización/desactivación.
- **Dependencias:** Etapa 0 y Etapa 2.
- **Tareas:**
  1. Crear colección en Qdrant con dimensión fija igual a la del modelo Gemini elegido y métrica Cosine.
  2. Implementar Flujo 1 en n8n: leer artículos activos y verificados → calcular hash o usar `articulo_id` como punto determinista → generar embedding con `task_type=RETRIEVAL_DOCUMENT` → upsert en Qdrant → registrar resultado.
  3. Implementar mecanismo de sincronización/borrado lógico cuando un artículo se desactiva (marcar inactivo en payload o eliminar vector, manteniendo validación obligatoria en BD en Flujo 2).
- **Rama sugerida:** `feat/etapa-3-n8n-indexacion`
- **Entregables:** Export JSON de Flujo 1 (`n8n/`), script/petición de inicialización de colección Qdrant.
- **Criterios de validación:** Re-ejecutar Flujo 1 no duplica puntos en Qdrant; modificar un artículo actualiza su vector; el conteo de vectores corresponde a artículos activos/verificados.
- **Pruebas asociadas:** Prueba de idempotencia de indexación y actualización de contenido en Qdrant.

### Etapa 4 — Búsqueda semántica, Asistente RAG, Historial y Evaluación (RF04, RF05, RF08)
- **Objetivo:** Integrar Spring Boot → n8n (**Flujo 2**) → Qdrant + Gemini, garantizando control de umbral, validación contra BD relacional, persistencia de consultas/respuestas/fuentes y calificación 1–5.
- **Dependencias:** Etapa 2 y Etapa 3.
- **Tareas:**
  1. Configurar parámetro configurable `rag.similarity-threshold` en Spring Boot / n8n y calibrarlo con consultas de prueba (ver [n8n/README.md](../../n8n/README.md)).
  2. Implementar Flujo 2 en n8n: generar embedding de consulta (`RETRIEVAL_QUERY`) → buscar top 3–5 en Qdrant sobre umbral → validar artículos activos/verificados contra BD relacional → generar respuesta con Gemini solo si existen fuentes válidas.
  3. Implementar endpoint en Spring Boot que valide descripción no vacía, registre `ConsultaIA` (`Pendiente` → `Respondida` / `Sin resultados` / `Error`), invoque Flujo 2, guarde `RespuestaIA` y `FuenteRespuesta`, y exponga historial + calificación (1–5).
  4. Probar resiliencia ante fallos del servicio de embeddings/n8n.
- **Rama sugerida:** `feat/etapa-4-n8n-rag`, `feat/etapa-4-backend-rag`
- **Entregables:** Export JSON de Flujo 2 (`n8n/`), endpoints RAG/Historial/Calificación en Spring Boot, evidencias Postman.
- **Criterios de validación:** Descripciones vacías se rechazan antes de llamar a n8n; sin fuentes relevantes devuelve estado `Sin resultados` sin inventar solución; un artículo desactivado nunca aparece en fuentes devueltas.
- **Pruebas asociadas:** **Pruebas Funcionales #1, #2, #3, #6, #7, #8, #9 y #10**.

### Etapa 5 — Módulo de Análisis de Datos y Frontend Integral (RF06, RF07 + UI)
- **Objetivo:** Implementar el componente central de analítica SQL en Spring Boot y construir la interfaz web completa (incidentes, conocimiento, asistente RAG y dashboard interactivo).
- **Dependencias:** Etapa 2 y Etapa 4.
- **Tareas:**
  1. Implementar consultas analíticas SQL parametrizadas (rango de fechas, categoría, prioridad) en Spring Boot según indicadores definidos en [database/README.md](../../database/README.md).
  2. Construir vistas HTML/CSS/JS consumiendo exclusivamente endpoints de Spring Boot.
  3. Integrar librería de gráficos JS (ej. Chart.js) enlazada a los endpoints analíticos reales, mostrando KPIs y tendencias filtrables.
  4. Contrastar cada cifra del dashboard contra ejecución directa en cliente SQL.
- **Rama sugerida:** `feat/etapa-5-analitica-sql`, `feat/etapa-5-frontend`
- **Entregables:** Endpoints analíticos, código Frontend completo, informe de análisis de datos (con mínimo 3 conclusiones con evidencia).
- **Criterios de validación:** 100% de cifras en UI coinciden con consultas SQL directas; el inspector de red del navegador no muestra ninguna petición hacia puertos/URLs de n8n, Qdrant ni Gemini.
- **Pruebas asociadas:** **Prueba Funcional #5** (evolución semanal contrastada con SQL) + verificación integral de UI sobre pruebas #1–#10.

### Etapa 6 — Pruebas integrales, estabilización, documentación final y entrega
- **Objetivo:** Ejecutar las 10 pruebas funcionales de punta a punta, consolidar evidencias, cerrar `AI_USAGE.md`, informe analítico y presentación final.
- **Dependencias:** Etapa 5.
- **Tareas:**
  1. Ejecutar el protocolo completo de las 10 pruebas funcionales (ver [docs/testing/README.md](../testing/README.md)).
  2. Registrar capturas, respuestas JSON Swagger/Postman y consultas SQL verificadoras.
  3. Redactar informe de análisis de datos (consultas, resultados, interpretación y >= 3 conclusiones respaldadas).
  4. Auditar repositorio: cero secretos, `.env.example` completo, `AI_USAGE.md` actualizado, merges hacia `main` limpios y trazables.
  5. Preparar presentación final y demo en vivo.
- **Rama sugerida:** `docs/etapa-6-cierre-pruebas`, PR final `develop` → `main`
- **Entregables:** Documento de pruebas, evidencias Swagger/Postman, Informe de análisis de datos, `AI_USAGE.md` final, presentación, release en `main`.
- **Criterios de validación:** Checklist de la Sección V aprobado al 100%.

---

## 4. Cronograma sugerido (tiempos relativos)

*Asume una duración de referencia de 6 semanas (ajustable a días equivalentes si el curso tiene menor duración).*

| Semana relativa | Etapa(s) activa(s) | Hito de cierre semanal |
|---|---|---|
| **Semana 1** | Etapa 0 + inicio Etapa 1 | Pendientes resueltos, Docker Compose operativo, DDL/ER aprobados. |
| **Semana 2** | Cierre Etapa 1 + Etapa 2 | Datos sintéticos cargados y API REST core (RF01–RF02) probada en Postman. |
| **Semana 3** | Etapa 3 + inicio Etapa 4 | Flujo 1 indexando sin duplicados en Qdrant; colección validada. |
| **Semana 4** | Cierre Etapa 4 | Flujo 2 RAG + persistencia `ConsultaIA`/`RespuestaIA`/`Calificacion` funcionando y umbral calibrado. |
| **Semana 5** | Etapa 5 | Endpoints SQL analíticos + Frontend completo con Dashboard interactivo verificado. |
| **Semana 6** | Etapa 6 | Ejecución completa de 10 pruebas funcionales, informe analítico, auditoría de repo y presentación. |

---

## 5. Módulo de análisis de datos (resumen de enlace)

El detalle completo de fórmulas, fragmentos SQL, fuentes, visualización y verificación se encuentra en [database/README.md](../../database/README.md#5-m%C3%B3dulo-de-an%C3%A1lisis-de-datos-componente-central).

---

## 6. Matriz de trazabilidad

| Requerimiento / Regla | Etapa | Prueba(s) asociada(s) | Evidencia esperada |
|---|---|---|---|
| **RF01** Gestión de incidentes | Etapa 1, 2, 5 | Prueba #4 + CRUD Postman | Request/Response Postman, filas en tabla `incidentes` |
| **RF02** Base de conocimiento (activos/verificados) | Etapa 1, 2, 5 | Prueba #6 | Cambio de estado en BD y exclusión comprobada |
| **RF03** Embeddings en n8n (sin duplicados) | Etapa 3 | Prueba de idempotencia | JSON Flujo 1 + conteo de puntos en Qdrant |
| **RF04** Búsqueda semántica (3–5, umbral) | Etapa 4 | Pruebas #1, #2, #3 | JSON respuesta con similitudes >= umbral |
| **RF05** Asistente RAG fundamentado | Etapa 4 | Pruebas #1, #2, #3, #6, #7 | Respuesta con citas o aviso explícito `Sin resultados` |
| **RF06** Análisis de datos SQL | Etapa 5 | Prueba #5 + verificación SQL | Salida de consultas SQL + informe analítico |
| **RF07** Dashboard interactivo real | Etapa 5 | Prueba #5 + inspección de red | Capturas UI comparadas con salida SQL directa |
| **RF08** Historial y calificación 1–5 | Etapa 4, 5 | Pruebas #9, #10 | Consulta historial + fila en `calificaciones` |
| **Regla:** Frontend aislado de n8n/Qdrant/Gemini | Etapa 4, 5 | Inspección DevTools Network | Captura Network mostrando solo llamadas a `/api/*` |
| **Regla:** Descripción vacía no ejecuta IA | Etapa 4 | Prueba #7 | HTTP 400 + ausencia de ejecución nueva en historial n8n |
| **Regla:** Manejo de fallos de embeddings/IA | Etapa 4 | Prueba #8 | Registro `ConsultaIA` con estado `Error` + respuesta controlada |

---

## 7. Riesgos técnicos y mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación concreta |
|---|---|---|---|
| **Cuotas y límites RPM/TPM de Google Gemini API** (errores HTTP 429) | Alta | Alto | Indexar por lotes controlados con pausas en Flujo 1; implementar backoff/reintento limitado en n8n; evitar re-indexar artículos sin cambios usando comparación por hash. |
| **Inconsistencia de dimensiones entre Gemini y Qdrant** | Media | Crítico | Fijar la dimensión en `.env.example` tras verificar `ai.google.dev`; documentar procedimiento obligatorio de recreación/reindexado de colección si cambia el modelo. |
| **Calibración inadecuada del umbral de similitud** | Alta | Alto | Probar al menos 5 consultas con solución esperada y 5 consultas sin cobertura (ruido/fuera de dominio) antes de fijar el valor por defecto en `.env`. |
| **Calidad pobre o incoherente de datos sintéticos** | Media | Alto | Validar con SQL que `fecha_resolucion >= fecha_creacion`, que existan múltiples semanas y prioridades, y redactar artículos realistas con síntomas diferenciables. |
| **Desincronización entre BD relacional y Qdrant** | Media | Alto | Validar obligatoriamente cada `articulo_id` devuelto por Qdrant contra la tabla `articulos_conocimiento` (`activo = true AND verificado = true`) dentro del Flujo 2 / Spring Boot. |
| **Fuga de secretos en Git** | Media | Crítico | Configurar `.gitignore` para `.env`, revisar `git diff` antes de cada commit/PR y usar exclusivamente placeholders en `.env.example`. |

---

## 8. Ajustes aplicados (Sección A)

> **AJUSTE:** Incorporar campo/validación dual `activo` y `verificado` en `ArticuloConocimiento` desde Etapa 1 | **Motivo:** C.7 lista `estado`, pero RF02 exige explícitamente que solo artículos "activos y verificados" se usen como fuente; modelar solo un booleano `activo` permitiría indexar borradores no verificados. | **Impacto:** Etapa 1 (DDL/JPA), Etapa 3 (filtro en Flujo 1), Etapa 4 (validación en Flujo 2).

> **AJUSTE:** Adelantar la verificación del modelo/dimensión de Gemini y la creación de la colección Qdrant a Etapa 0/3 antes de cargar artículos definitivos | **Motivo:** Si el equipo cambia de modelo de embeddings o de dimensión después de poblar Qdrant, Qdrant rechazará los vectores o devolverá similitudes inválidas, obligando a reindexar todo. | **Impacto:** Etapa 0, Etapa 3, `infra/README.md`.

> **AJUSTE:** Incluir un `contenido_hash` (SHA-256 de título + problema + síntomas + causa + solución) en el payload de Qdrant y/o tabla de artículos | **Motivo:** Evita consumir cuota innecesaria de Gemini en re-indexaciones cuando el texto del artículo no ha cambiado, mitigando límites RPM/RPD de la API gratuita. | **Impacto:** Etapa 1, Etapa 3 (Flujo 1), Riesgo de cuotas Gemini.

> **AJUSTE:** Centralizar el filtro de descripción vacía primero en Spring Boot (antes de llamar al webhook de n8n) y reforzarlo en n8n | **Motivo:** Cumple la regla de negocio y evita latencia y consumo innecesario de ejecuciones en n8n ante entradas inválidas. | **Impacto:** Etapa 4, Prueba Funcional #7.

---

## 9. Lista de verificación final (Sección V)

Antes de dar por cerrado el proyecto y presentar al profesor, verificar cada ítem:

- [ ] Cubre RF01 a RF08 y cada regla de negocio.
- [ ] Cada una de las 10 pruebas funcionales tiene una etapa asignada y evidencia registrada.
- [ ] El frontend no accede directamente a n8n, Qdrant ni Gemini.
- [ ] La dimensión de los vectores coincide entre el modelo de Gemini verificado y la colección de Qdrant.
- [ ] El umbral de similitud está definido como parámetro configurable y tiene justificación basada en pruebas con los datos sintéticos.
- [ ] Los indicadores del dashboard se calculan con consultas SQL reproducibles (y coinciden con la lista definitiva confirmada de Sección 6).
- [ ] Todos los entregables tienen responsable y etapa asignada.
- [ ] El plan de ramas y commits es progresivo (sin entregas monolíticas al final).
- [ ] `AI_USAGE.md` está previsto desde la Etapa 0 y actualizado en cada etapa.
- [ ] No hay claves de API ni credenciales reales en el repositorio.
