# DOCUMENTO DE GESTIÓN ÁGIL — Documento SCRUM (`NSA`)

**Proyecto:** Next Support (NSA) — Gestión de Incidentes Tecnológicos con Análisis de Datos, Búsqueda Semántica y Asistente RAG  
**Subtítulo:** Roles · Sprints · Historias de usuario · Tareas por persona · Seguimiento · Evidencias

| Campo | Valor |
|---|---|
| **ESTUDIANTES / EQUIPO** | `[Definir integrantes del equipo]` |
| **DOCENTES** | `[Nombre del docente]` |
| **INSTITUCIÓN / PROGRAMA** | `[Institución · Programa]` |
| **PERIODO** | `30/11/2026 – 10/01/2027` *(propuesto; referencia relativa: Semanas 1 a 6)* |

---

## Contenido

| Sección | Descripción |
|---|---|
| **01** | **Roles asignados:** Quién ocupa cada rol Scrum y qué responsabilidades asume *(encargados por definir)*. |
| **02** | **Definición de sprints:** Duración, objetivos, cronograma relativo y ceremonias de cada sprint. |
| **03** | **Historias de usuario (`NSA-01` a `NSA-10`):** Backlog priorizado y fichas completas con criterios de aceptación verificables. |
| **04** | **Herramienta de seguimiento y Tareas por persona (`NSA-T01` a `NSA-T28`):** Tablero, columnas, campos y desglose de tareas agrupado por perfil/persona. |
| **05** | **Evidencias:** Lista de verificación, capturas del tablero y plantilla de cierre del proyecto. |

---

## 01 · Roles asignados

### Roles del equipo

| Product Owner | Scrum Master | Equipo de desarrollo |
|---|---|---|
| **Responsable:** `[Definir encargado]` | **Responsable:** `[Definir encargado]` | **Responsables:** `[Definir encargados]` |
| • Define y prioriza el backlog (`NSA-01` a `NSA-10`)<br>• Redacta y ajusta historias de usuario y criterios de aceptación<br>• Confirma pendientes con el docente y acepta/rechaza entregables | • Facilita planificación, dailies, revisión y retrospectiva<br>• Identifica y elimina impedimentos (ej. cuotas Gemini, bloqueos Docker)<br>• Vela por cumplimiento de DoD y trazabilidad Git | • Estima y ejecuta tareas técnicas por perfil<br>• Entrega incrementos funcionales por sprint<br>• Registra evidencias SQL, Postman, UI y actualiza `AI_USAGE.md` |

### Asignación de roles

| Rol | Persona asignada | Sprints en los que actúa | Observaciones |
|---|---|---|---|
| Product Owner | `[Definir encargado]` | Sprint 1 – 3 | Gestiona priorización y valida cumplimiento de RF01–RF08 |
| Scrum Master | `[Definir encargado]` | Sprint 1 – 3 | Controla avance del tablero, PRs y bloqueos técnicos |
| Equipo de desarrollo — Perfil A (Backend Spring Boot) | `[Definir encargado]` | Sprint 1 – 3 | API REST, JPA, validación de fuentes y puente exclusivo hacia n8n |
| Equipo de desarrollo — Perfil B (BD & Analítica SQL) | `[Definir encargado]` | Sprint 1 – 3 | Modelo relacional, seeds sintéticos, SQL analítico e informe |
| Equipo de desarrollo — Perfil C (n8n, Qdrant & Gemini) | `[Definir encargado]` | Sprint 1 – 3 | Docker Compose, Flujo 1 Indexación, Flujo 2 RAG y calibración de umbral |
| Equipo de desarrollo — Perfil D (Frontend & QA/Docs) | `[Definir encargado]` | Sprint 1 – 3 | Vistas HTML/CSS/JS, gráficos Dashboard, 10 pruebas y `AI_USAGE.md` |
| Revisor / docente | `[Nombre del docente]` | Sprint 1 – 3 | Revisa avances, aclara `[PENDIENTE]` de Secciones 6, 8 y 9 |

> *Nota: Si el equipo tiene menos de 4 personas, una misma persona puede asumir más de un perfil técnico indicando su nombre en cada fila correspondiente.*

---

## 02 · Definición de sprints y Cronograma

### Parámetros generales

| Parámetro | Valor |
|---|---|
| **DURACIÓN DEL SPRINT** | 2 semanas *(por sprint)* |
| **NÚMERO DE SPRINTS** | 3 Sprints *(6 semanas relativas totales)* |
| **CAPACIDAD POR SPRINT** | `48 h (Sprint 1 y 2) · 33 h (Sprint 3) · 129 h totales` |
| **FECHA DE INICIO** | `30/11/2026` *(propuesto; Semana 1, Día 1)* |

### Plan de sprints (Cronograma)

| Sprint | Etapas del plan asociadas | Objetivo del sprint | Inicio | Fin | Estado |
|---|---|---|---|---|---|
| **Sprint 1** | Etapas 0, 1 y 2 | Levantar infraestructura base Docker/Git, resolver pendientes, implementar modelo relacional con datos sintéticos y exponer API REST core de Incidentes (RF01) y Base de Conocimiento (RF02). | `30/11/2026` *(Sem. 1)* | `13/12/2026` *(Sem. 2)* | Planificado |
| **Sprint 2** | Etapas 3 y 4 | Implementar Flujo 1 de indexación (RF03) en n8n+Qdrant+Gemini y Flujo 2 RAG (RF04/RF05) orquestado desde Spring Boot con historial, manejo de errores y calificación 1–5 (RF08). | `14/12/2026` *(Sem. 3)* | `27/12/2026` *(Sem. 4)* | Planificado |
| **Sprint 3** | Etapas 5 y 6 | Construir el módulo central de análisis SQL (RF06), el Frontend completo con Dashboard interactivo real (RF07), ejecutar las 10 pruebas funcionales obligatorias y cerrar entregables finales. | `28/12/2026` *(Sem. 5)* | `10/01/2027` *(Sem. 6)* | Planificado |

> **Nota sobre fechas:** el cronograma usa fechas propuestas a partir del lunes **30/11/2026**. Ajustar al calendario académico oficial sin alterar la secuencia de etapas ni la duración de 2 semanas por sprint.

### Cronograma semanal (fechas propuestas)

| Semana | Fechas | Etapa(s) activa(s) | Actividades clave | Hito de cierre semanal |
|---|---|---|---|---|
| **Semana 1** | 30/11/2026 – 06/12/2026 | Etapa 0 + inicio Etapa 1 | Resolver pendientes P-01 a P-07; Docker Compose; Git y `AI_USAGE.md`; DDL/ER v1. | Stack operativo y DDL/ER aprobados. |
| **Semana 2** | 07/12/2026 – 13/12/2026 | Etapas 1 y 2 | `seed.sql`; entidades JPA; API REST de incidentes (RF01) y conocimiento (RF02); Swagger/Postman. | API core probada y datos sintéticos cargados. |
| **Semana 3** | 14/12/2026 – 20/12/2026 | Etapa 3 + inicio Etapa 4 | Colección Qdrant; Flujo 1 de indexación; hash anti-duplicados; inicio de calibración. | Indexación sin duplicados validada. |
| **Semana 4** | 21/12/2026 – 27/12/2026 | Etapa 4 | Flujo 2 RAG; persistencia `ConsultaIA`/`RespuestaIA`/`FuenteRespuesta`; historial y calificación 1–5; umbral calibrado. | RAG fundamentado y auditable. |
| **Semana 5** | 28/12/2026 – 03/01/2027 | Etapa 5 | Consultas SQL KPI-01 a KPI-07; endpoints `/api/analitica/*`; frontend y dashboard interactivo. | Dashboard contrastado contra SQL. |
| **Semana 6** | 04/01/2027 – 10/01/2027 | Etapa 6 | 10 pruebas funcionales; informe analítico; auditoría de repo; `AI_USAGE.md` final; presentación. | Entrega final y merge `develop` → `main`. |

### Ceremonias

| Ceremonia | Frecuencia / Momento | Propósito |
|---|---|---|
| **Planificación** | Al inicio de cada sprint | Definir objetivo, confirmar encargados de historias/tareas y verificar dependencias. |
| **Daily** | Diario o interdiario (máx. 15 min) | Reportar qué se hizo, qué sigue hoy y qué bloqueos existen (ej. límites API o Docker). |
| **Revisión (Review)** | Al cierre de cada sprint | Demostrar incremento funcional con API/UI/SQL ejecutándose en vivo. |
| **Retrospectiva** | Tras la revisión | Identificar qué funcionó, qué mejorar y acciones concretas para el siguiente sprint. |

### Definición de Hecho (DoD)
- Código implementado en rama `feature/*` e integrado en `develop` mediante Pull Request revisado.
- Criterios de aceptación de la historia cumplidos al 100%.
- Pruebas unitarias/funcionales asociadas ejecutadas sin errores críticos (sin secretos en el repo).
- Documentación y `AI_USAGE.md` actualizados en el sprint.
- Evidencia (captura, JSON Swagger/Postman o salida SQL) cargada y enlazada en el tablero.

---

## 03 · Historias de usuario (`NSA`)

### Backlog priorizado

| ID | Historia | Requerimiento(s) | Prioridad | Puntos | Sprint | Encargado | Estado |
|---|---|---|---|---|---|---|---|
| **NSA-01** | Configuración de entorno Docker, Git y gobernanza `AI_USAGE.md` | C.3, C.10, C.13, C.14 | Alta | 3 | Sprint 1 | `[Definir encargado]` | Por hacer |
| **NSA-02** | Esquema relacional, integridad referencial y datos sintéticos | C.7, C.11 | Alta | 5 | Sprint 1 | `[Definir encargado]` | Por hacer |
| **NSA-03** | Gestión y filtrado de incidentes tecnológicos | RF01 (Prueba #4) | Alta | 5 | Sprint 1 | `[Definir encargado]` | Por hacer |
| **NSA-04** | Gestión de base de conocimiento activa y verificada | RF02 | Alta | 3 | Sprint 1 | `[Definir encargado]` | Por hacer |
| **NSA-05** | Indexación vectorial de artículos sin duplicados en Qdrant | RF03 | Alta | 5 | Sprint 2 | `[Definir encargado]` | Por hacer |
| **NSA-06** | Búsqueda semántica y asistente RAG fundamentado desde Spring Boot | RF04, RF05 (Pruebas #1–#3, #6–#8) | Alta | 8 | Sprint 2 | `[Definir encargado]` | Por hacer |
| **NSA-07** | Historial de asistencias IA y calificación de utilidad 1–5 | RF08 (Pruebas #9–#10) | Media | 3 | Sprint 2 | `[Definir encargado]` | Por hacer |
| **NSA-08** | Módulo central de análisis de datos con consultas SQL reales | RF06 (Prueba #5) | Alta | 5 | Sprint 3 | `[Definir encargado]` | Por hacer |
| **NSA-09** | Frontend integral y Dashboard interactivo conectado a SQL real | RF01–RF08, RF07 (Prueba #5) | Alta | 8 | Sprint 3 | `[Definir encargado]` | Por hacer |
| **NSA-10** | Validación integral (10 pruebas), informe analítico y cierre | C.12, C.13 | Alta | 5 | Sprint 3 | `[Definir encargado]` | Por hacer |

---

### Fichas de historias de usuario

#### NSA-01 · Configuración de entorno Docker, Git y gobernanza `AI_USAGE.md`
| Campo | Detalle |
|---|---|
| **Historia** | Como miembro del equipo de desarrollo, quiero contar con un entorno Docker Compose reproducible, ramas Git estructuradas y `AI_USAGE.md`, para trabajar colaborativamente sin fugas de credenciales ni diferencias entre máquinas. |
| **Criterios de aceptación** | ☐ `.env.example` documentado sin claves reales y `.env` excluido en `.gitignore`.<br>☐ `docker compose up` levanta BD relacional, Qdrant y n8n comunicándose por red interna.<br>☐ Confirmados modelos vigentes de Gemini y dimensión exacta en `ai.google.dev`.<br>☐ Ramas `main` y `develop` creadas con `AI_USAGE.md` inicializado en la raíz. |
| **Prioridad** | Alta |
| **Puntos de historia** | 3 |
| **Sprint asignado** | Sprint 1 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-02 · Esquema relacional, integridad referencial y datos sintéticos
| Campo | Detalle |
|---|---|
| **Historia** | Como desarrollador backend/analista, quiero disponer del modelo relacional normalizado con claves foráneas, índices y datos sintéticos coherentes, para garantizar la integridad de la fuente de verdad y alimentar las consultas analíticas. |
| **Criterios de aceptación** | ☐ Las 8 tablas mínimas (`usuarios`, `categorias`, `incidentes`, `articulos_conocimiento`, `consultas_ia`, `respuestas_ia`, `fuentes_respuesta`, `calificaciones`) ejecutan limpias desde script SQL.<br>☐ Restricciones `CHECK` e índices justificados aplicados y mapeados en entidades JPA.<br>☐ Script `seed.sql` carga incidentes distribuidos en varias semanas, categorías, prioridades y estados con `fecha_resolucion >= fecha_creacion`.<br>☐ Incluye artículos activos/verificados y al menos 1–2 inactivos para pruebas. |
| **Prioridad** | Alta |
| **Puntos de historia** | 5 |
| **Sprint asignado** | Sprint 1 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-03 · Gestión y filtrado de incidentes tecnológicos (RF01)
| Campo | Detalle |
|---|---|
| **Historia** | Como técnico de soporte, quiero registrar, consultar, filtrar y actualizar el estado de los incidentes desde la API REST, para centralizar la operación diaria y mantener trazabilidad de resolución. |
| **Criterios de aceptación** | ☐ `POST /api/incidentes` valida campos obligatorios y registra fecha de creación.<br>☐ `GET /api/incidentes` filtra por fechas, categoría, prioridad y estado coincidiendo con SQL directo (Prueba #4).<br>☐ `PATCH /api/incidentes/{id}/estado` actualiza estado y registra `fecha_resolucion` al resolver/cerrar.<br>☐ Endpoints documentados en Swagger/OpenAPI y probados en Postman. |
| **Prioridad** | Alta |
| **Puntos de historia** | 5 |
| **Sprint asignado** | Sprint 1 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-04 · Gestión de base de conocimiento activa y verificada (RF02)
| Campo | Detalle |
|---|---|
| **Historia** | Como administrador técnico, quiero crear, editar, verificar y activar/desactivar artículos de conocimiento, para asegurar que solo soluciones validadas alimenten al asistente inteligente. |
| **Criterios de aceptación** | ☐ Artículos almacenan título, problema, síntomas, causa, solución, `activo`, `verificado` y fecha.<br>☐ Endpoint dedicado permite cambiar estado `activo`/`verificado` con persistencia inmediata.<br>☐ Artículos marcados como inactivos o no verificados quedan excluidos de consultas activas y de elegibilidad RAG. |
| **Prioridad** | Alta |
| **Puntos de historia** | 3 |
| **Sprint asignado** | Sprint 1 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-05 · Indexación vectorial de artículos sin duplicados en Qdrant (RF03)
| Campo | Detalle |
|---|---|
| **Historia** | Como sistema de automatización, quiero indexar en Qdrant únicamente artículos activos y verificados usando embeddings de Gemini, para habilitar búsquedas semánticas rápidas sin duplicar registros ni desperdiciar cuota API. |
| **Criterios de aceptación** | ☐ Colección en Qdrant creada con dimensión exactamente igual a la configurada en Gemini y métrica Cosine.<br>☐ Flujo 1 en n8n lee artículos activos/verificados y genera embeddings con `task_type = RETRIEVAL_DOCUMENT`.<br>☐ Re-ejecutar el flujo no crea puntos duplicados (uso de ID determinista y comparación por `contenido_hash`).<br>☐ Modificar un artículo actualiza su vector y desactivarlo impide su uso posterior. |
| **Prioridad** | Alta |
| **Puntos de historia** | 5 |
| **Sprint asignado** | Sprint 2 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-06 · Búsqueda semántica y asistente RAG fundamentado desde Spring Boot (RF04, RF05)
| Campo | Detalle |
|---|---|
| **Historia** | Como técnico de soporte, quiero consultar el asistente RAG con la descripción de un incidente a través de Spring Boot, para recibir una solución fundamentada exclusivamente en 3–5 artículos verificados o un aviso explícito si no hay cobertura. |
| **Criterios de aceptación** | ☐ Descripciones vacías se rechazan con HTTP 400 en Spring Boot sin disparar n8n ni Gemini (Prueba #7).<br>☐ Flujo 2 usa `task_type = RETRIEVAL_QUERY`, recupera 3–5 candidatos sobre el umbral calibrado y valida en BD que sigan activos/verificados (Prueba #6).<br>☐ Si hay fuentes válidas, responde con solución sugerida, pasos, fuentes y similitudes (Pruebas #1 y #2) y guarda estado `RESPONDIDA`.<br>☐ Si no hay fuentes relevantes, informa ausencia de información con estado `SIN_RESULTADOS` sin inventar (Prueba #3); ante fallos externos registra estado `ERROR` (Prueba #8). |
| **Prioridad** | Alta |
| **Puntos de historia** | 8 |
| **Sprint asignado** | Sprint 2 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-07 · Historial de asistencias IA y calificación de utilidad 1–5 (RF08)
| Campo | Detalle |
|---|---|
| **Historia** | Como técnico o supervisor, quiero consultar el historial completo de asistencias de un incidente y calificar del 1 al 5 la utilidad de cada respuesta, para auditar el desempeño del asistente RAG. |
| **Criterios de aceptación** | ☐ `GET /api/incidentes/{id}/asistencias` retorna cronológicamente consulta, pregunta, estado, respuesta y fuentes (Prueba #9).<br>☐ `POST /api/respuestas/{id}/calificaciones` valida puntuación entera entre 1 y 5 y guarda comentario opcional (Prueba #10).<br>☐ La calificación persiste en BD y actualiza los cálculos de utilidad promedio. |
| **Prioridad** | Media |
| **Puntos de historia** | 3 |
| **Sprint asignado** | Sprint 2 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-08 · Módulo central de análisis de datos con consultas SQL reales (RF06)
| Campo | Detalle |
|---|---|
| **Historia** | Como coordinador de soporte, quiero obtener indicadores analíticos calculados directamente con SQL sobre el histórico de incidentes y asistencias, para identificar tendencias, cuellos de botella y causas frecuentes con cifras verificables. |
| **Criterios de aceptación** | ☐ Endpoints analíticos aceptan filtros por fechas, categoría y prioridad.<br>☐ Calculan al menos: totales/distribución, % resolución, tiempo promedio de atención, tendencia semanal (Prueba #5), top categorías, efectividad RAG y promedio de calificaciones.<br>☐ 100% de los valores devueltos coinciden exactamente al ejecutar las consultas SQL directamente en BD. |
| **Prioridad** | Alta |
| **Puntos de historia** | 5 |
| **Sprint asignado** | Sprint 3 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-09 · Frontend integral y Dashboard interactivo conectado a SQL real (RF07)
| Campo | Detalle |
|---|---|
| **Historia** | Como usuario de soporte, quiero una interfaz web clara para gestionar incidentes, artículos, consultar el asistente RAG y explorar el dashboard analítico con gráficos interactivos, sin que el navegador acceda jamás a servicios externos de IA. |
| **Criterios de aceptación** | ☐ Vistas funcionales para Incidentes, Conocimiento, Asistente RAG (con citas, similitud y calificación 1–5) y Dashboard.<br>☐ Gráficos JS interactivos actualizados dinámicamente según filtros de fecha, categoría y prioridad.<br>☐ Cero cifras generadas por IA o hardcodeadas; coinciden con consultas SQL (Prueba #5).<br>☐ Inspección de red (DevTools) confirma 0 llamadas directas del navegador a n8n, Qdrant o Gemini. |
| **Prioridad** | Alta |
| **Puntos de historia** | 8 |
| **Sprint asignado** | Sprint 3 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

#### NSA-10 · Validación integral (10 pruebas), informe analítico y cierre
| Campo | Detalle |
|---|---|
| **Historia** | Como equipo del proyecto, queremos ejecutar y documentar las 10 pruebas funcionales obligatorias, el informe de análisis de datos y la auditoría del repositorio, para garantizar una entrega completa, trazable y verificable. |
| **Criterios de aceptación** | ☐ Documento de pruebas con evidencias (capturas, JSON, SQL) para las 10 pruebas obligatorias de la Sección C.12.<br>☐ Informe de análisis de datos con SQL, interpretación y mínimo 3 conclusiones respaldadas por cifras.<br>☐ `AI_USAGE.md` actualizado en todas las etapas, diagramas ER/arquitectura finales y presentación lista.<br>☐ Merge limpio `develop` → `main` sin secretos y con historial de commits progresivo por integrante. |
| **Prioridad** | Alta |
| **Puntos de historia** | 5 |
| **Sprint asignado** | Sprint 3 |
| **Responsable** | `[Definir encargado]` |
| **Estado** | Por hacer |

---

## 04 · Herramienta de seguimiento y Tareas por persona

### Herramienta seleccionada

| Campo | Valor |
|---|---|
| **Herramienta** | `[GitHub Projects / Trello / Jira — definir]` |
| **Enlace al tablero** | `[URL del tablero]` |
| **Tipo de acceso** | `[Público / Privado con acceso al docente]` |
| **Fecha de creación** | `[dd/mm/aaaa]` |

### Flujo del tablero

| Por hacer | En progreso | En revisión | Hecho |
|---|---|---|---|
| Historias y tareas `NSA-*` aprobadas para el sprint. | Tareas en ejecución por su encargado asignado. | Tareas con PR abierto o pendientes de validación QA/SQL. | Tareas que cumplen la Definición de Hecho (DoD) y tienen evidencia. |

### Campos registrados en cada tarea

| Campo | Descripción | Ejemplo |
|---|---|---|
| **ID** | Identificador único con prefijo `NSA-T` | `NSA-T09` |
| **Tipo de tarea** | Naturaleza de la actividad | Infraestructura, BD, Backend, Automatización IA, Frontend, Pruebas/Docs |
| **Descripción** | Detalle concreto de lo que debe realizarse | Implementar filtro de incidentes por categoría y fecha en Spring Boot |
| **Prioridad** | Importancia y urgencia | Alta / Media |
| **Estado** | Columna del flujo de trabajo | Por hacer / En progreso / En revisión / Hecho |
| **Sprint** | Período de desarrollo asignado | Sprint 1 / Sprint 2 / Sprint 3 |
| **Responsable** | Persona asignada por el líder/equipo | `[Definir encargado]` |
| **Estimación** | Esfuerzo estimado en horas | `4 h` |

---

### Desglose de tareas por persona (`NSA-T01` a `NSA-T28`)

> **Instrucción para el equipo:** Las tareas están agrupadas en **4 perfiles individuales** para equilibrar carga y participación individual en Git. Reemplaza `[Definir encargado]` con el nombre real en cada bloque (si el equipo es de 2 o 3 personas, reasigna un perfil completo o distribuye sus `NSA-T*`).

#### Persona 1 — Backend Spring Boot & Arquitectura (`[Definir encargado]`)
| ID | Historia | Tipo | Descripción de la tarea | Prioridad | Sprint | Estado | Est. | Encargado |
|---|---|---|---|---|---|---|---|---|
| **NSA-T01** | NSA-01 | Backend / Git | Inicializar proyecto Spring Boot, estructura de paquetes, `application.yml` con variables de entorno y rama `develop`. | Alta | Sprint 1 | Por hacer | 4 h | `[Definir encargado]` |
| **NSA-T02** | NSA-02 | Backend / JPA | Mapear las 8 entidades JPA, enums de estado/prioridad y repositorios Spring Data sin exponer entidades en controladores. | Alta | Sprint 1 | Por hacer | 5 h | `[Definir encargado]` |
| **NSA-T03** | NSA-03 | Backend | Implementar DTOs, Service y Controller REST de Incidentes (crear, detalle, filtros dinámicos, cambio de estado y fecha de resolución). | Alta | Sprint 1 | Por hacer | 6 h | `[Definir encargado]` |
| **NSA-T04** | NSA-04 | Backend | Implementar endpoints CRUD de `ArticuloConocimiento` incluyendo activación/desactivación y marcado de verificación. | Alta | Sprint 1 | Por hacer | 4 h | `[Definir encargado]` |
| **NSA-T05** | NSA-06 | Backend | Implementar cliente HTTP (`RestClient`/`WebClient`) hacia webhook de n8n con timeouts y manejo de errores controlados. | Alta | Sprint 2 | Por hacer | 4 h | `[Definir encargado]` |
| **NSA-T06** | NSA-06 | Backend | Implementar flujo RAG en Service: validar descripción no vacía, persistir `ConsultaIA` (`PENDIENTE`→`RESPONDIDA`/`SIN_RESULTADOS`/`ERROR`) y revalidar en BD que fuentes sigan activas/verificadas. | Alta | Sprint 2 | Por hacer | 7 h | `[Definir encargado]` |
| **NSA-T07** | NSA-07 | Backend | Implementar endpoints de historial de asistencias por incidente (`GET`) y registro/validación de calificaciones 1–5 (`POST`), más documentación Swagger/OpenAPI. | Media | Sprint 2 | Por hacer | 4 h | `[Definir encargado]` |

#### Persona 2 — Base de Datos Relacional & Analítica SQL (`[Definir encargado]`)
| ID | Historia | Tipo | Descripción de la tarea | Prioridad | Sprint | Estado | Est. | Encargado |
|---|---|---|---|---|---|---|---|---|
| **NSA-T08** | NSA-01 | BD / Docs | Confirmar motor relacional (PostgreSQL o MySQL) y elaborar diagrama Entidad-Relación (v1 y versión final). | Alta | Sprint 1 | Por hacer | 4 h | `[Definir encargado]` |
| **NSA-T09** | NSA-02 | BD | Escribir script SQL DDL completo con llaves foráneas (`ON DELETE RESTRICT`), restricciones `CHECK` e índices justificados. | Alta | Sprint 1 | Por hacer | 5 h | `[Definir encargado]` |
| **NSA-T10** | NSA-02 | BD | Construir script `seed.sql` con datos sintéticos consistentes (varias semanas, categorías, prioridades, fechas de resolución válidas y artículos activos/inactivos). | Alta | Sprint 1 | Por hacer | 5 h | `[Definir encargado]` |
| **NSA-T11** | NSA-08 | BD / Analítica | Confirmar lista final de indicadores de Sección 6 y redactar/probar las consultas SQL parametrizadas (KPI-01 a KPI-07). | Alta | Sprint 3 | Por hacer | 6 h | `[Definir encargado]` |
| **NSA-T12** | NSA-08 | Backend / SQL | Exponer endpoints `/api/analitica/*` en Spring Boot alimentados por consultas SQL nativas o JPQL verificables. | Alta | Sprint 3 | Por hacer | 5 h | `[Definir encargado]` |
| **NSA-T13** | NSA-10 | Analítica / QA | Ejecutar contraste SQL directo contra resultados del dashboard (Prueba #5) y redactar el Informe de Análisis de Datos (>= 3 conclusiones con evidencia). | Alta | Sprint 3 | Por hacer | 5 h | `[Definir encargado]` |

#### Persona 3 — Automatización n8n, Qdrant & Google Gemini (`[Definir encargado]`)
| ID | Historia | Tipo | Descripción de la tarea | Prioridad | Sprint | Estado | Est. | Encargado |
|---|---|---|---|---|---|---|---|---|
| **NSA-T14** | NSA-01 | Infra / Docker | Configurar `docker-compose.yml`, `.env.example` (sin secretos), red interna y verificar arranque saludable de BD, Qdrant y n8n. | Alta | Sprint 1 | Por hacer | 5 h | `[Definir encargado]` |
| **NSA-T15** | NSA-01 | IA / Docs | Verificar en `ai.google.dev` modelos vigentes de embeddings/generación y elaborar el diagrama de arquitectura oficial. | Alta | Sprint 1 | Por hacer | 3 h | `[Definir encargado]` |
| **NSA-T16** | NSA-05 | Vectorial | Crear colección en Qdrant con dimensión fija coincidente con Gemini y métrica Cosine; documentar script/petición de inicialización. | Alta | Sprint 2 | Por hacer | 3 h | `[Definir encargado]` |
| **NSA-T17** | NSA-05 | Automatización IA | Construir y exportar **Flujo 1 (Indexación)** en n8n: lectura de artículos activos/verificados, hash SHA-256 anti-duplicados, embedding `RETRIEVAL_DOCUMENT` y upsert en Qdrant. | Alta | Sprint 2 | Por hacer | 6 h | `[Definir encargado]` |
| **NSA-T18** | NSA-06 | Automatización IA | Construir y exportar **Flujo 2 (RAG)** en n8n: webhook desde Spring Boot, guardia vacía, `RETRIEVAL_QUERY`, búsqueda top 3–5 con umbral, validación BD y generación estricta con Gemini. | Alta | Sprint 2 | Por hacer | 7 h | `[Definir encargado]` |
| **NSA-T19** | NSA-06 | IA / Calibración | Ejecutar matriz de calibración de umbral (5 consultas cubiertas vs 5 sin cobertura), documentar justificación y configurar manejo de fallos 429/timeout (Prueba #8). | Alta | Sprint 2 | Por hacer | 5 h | `[Definir encargado]` |

#### Persona 4 — Frontend, Dashboard Interactivo & QA/Documentación (`[Definir encargado]`)
| ID | Historia | Tipo | Descripción de la tarea | Prioridad | Sprint | Estado | Est. | Encargado |
|---|---|---|---|---|---|---|---|---|
| **NSA-T20** | NSA-01 | Gobernanza / Docs | Configurar `.gitignore`, plantilla inicial de `AI_USAGE.md` en la raíz y tablero de seguimiento del equipo. | Alta | Sprint 1 | Por hacer | 3 h | `[Definir encargado]` |
| **NSA-T21** | NSA-09 | Frontend | Construir estructura base HTML/CSS y cliente JS `api.js` consumiendo exclusivamente `/api/*` de Spring Boot. | Alta | Sprint 1 | Por hacer | 4 h | `[Definir encargado]` |
| **NSA-T22** | NSA-09 | Frontend | Implementar vistas de **Gestión de Incidentes** (RF01) y **Base de Conocimiento** (RF02) con filtros y cambio de estado/activación. | Alta | Sprint 2 | Por hacer | 6 h | `[Definir encargado]` |
| **NSA-T23** | NSA-09 | Frontend | Implementar vista de **Asistente RAG** (RF04/RF05/RF08): consulta, renderizado de pasos/fuentes/similitud, aviso `SIN_RESULTADOS`, historial y calificación 1–5. | Alta | Sprint 2 | Por hacer | 6 h | `[Definir encargado]` |
| **NSA-T24** | NSA-09 | Frontend | Implementar **Dashboard Analítico** (RF07) con gráficos JS interactivos filtrables por fechas, categoría y prioridad conectados a `/api/analitica/*`. | Alta | Sprint 3 | Por hacer | 6 h | `[Definir encargado]` |
| **NSA-T25** | NSA-10 | Pruebas / QA | Armar colección Postman compartida y ejecutar las **10 pruebas funcionales obligatorias** recopilando capturas, JSON y verificación en DevTools Network. | Alta | Sprint 3 | Por hacer | 6 h | `[Definir encargado]` |
| **NSA-T26** | NSA-10 | Docs / Cierre | Consolidar Documento de Pruebas, actualización final de `AI_USAGE.md` (con aportes por sprint), presentación final y checklist de cierre. | Alta | Sprint 3 | Por hacer | 5 h | `[Definir encargado]` |

*(Nota: Las tareas `NSA-T27` y `NSA-T28` quedan reservadas para correcciones `fix/*` surgidas durante las pruebas de Sprint 2 y Sprint 3, documentando el `AJUSTE` correspondiente en [docs/plan/README.md](../plan/README.md).)*

---

## 05 · Evidencias

### Lista de verificación

| ✓ | Evidencia | Descripción | Ubicación / enlace |
|---|---|---|---|
| ☐ | **Repositorio del proyecto** | Enlace a GitHub con ramas (`main`, `develop`, `feature/*`, `fix/*`) e historial progresivo por integrante | `[URL del repositorio]` |
| ☐ | **Capturas del tablero** | Tablero al cierre de Sprint 1, Sprint 2 y Sprint 3 con tareas `NSA-T*`, encargados y prioridades | `[Carpeta / enlace a capturas]` |
| ☐ | **Historias de usuario** | Fichas `NSA-01` a `NSA-10` con criterios de aceptación marcados y revisados | [docs/scrum/README.md](README.md) |
| ☐ | **Evidencias Swagger / Postman** | Colección exportada y capturas de endpoints RF01–RF08 | `[docs/testing/postman/]` |
| ☐ | **Documento de pruebas (10 pruebas)** | Evidencia paso a paso de las 10 pruebas obligatorias y calibración de umbral | [docs/testing/README.md](../testing/README.md) |
| ☐ | **Informe de análisis de datos** | Consultas SQL, capturas comparativas del dashboard y >= 3 conclusiones con evidencia | `[docs/analitica/informe-analisis.md]` |
| ☐ | **Videos de revisión** | Grabación breve de la demostración al cierre de cada sprint *(si aplica)* | `[URL del video]` |
| ☐ | **Actas de retrospectiva y `AI_USAGE.md`** | Mejoras aplicadas entre sprints y registro continuo de uso de IA | `[AI_USAGE.md]` |

### Capturas del tablero

| Captura del tablero · Sprint 1 | Captura del tablero · Sprint 2 | Captura del tablero · Sprint 3 |
|---|---|---|
| `[Insertar captura cierre Sprint 1]` | `[Insertar captura cierre Sprint 2]` | `[Insertar captura cierre Sprint 3]` |

### Cierre del proyecto *(completar al finalizar Sprint 3)*

| Qué funcionó | Qué mejorar | Próximos pasos |
|---|---|---|
| `[Aspecto 1 observado en retrospectivas]`<br>`[Aspecto 2 observado en retrospectivas]` | `[Aspecto 1 a mejorar]`<br>`[Aspecto 2 a mejorar]` | `[Acción 1 de evolución o despliegue]`<br>`[Acción 2 de mantenimiento]` |
