# Next Support — Plataforma de Gestión de Incidentes con Analítica, Búsqueda Semántica y RAG

Sistema web para centralizar incidentes tecnológicos, analizar su comportamiento histórico mediante SQL e indicadores interactivos, y asistir a los técnicos de soporte con recuperación semántica (Qdrant) y respuestas fundamentadas (Google Gemini + RAG) orquestadas desde n8n y protegidas por un backend en Spring Boot.

> [!IMPORTANT]
> Este repositorio contiene la **planificación técnica, arquitectura, guías modulares y criterios de validación** del proyecto. Cada componente cuenta con su propio `README.md` con decisiones justificadas, fragmentos parciales de referencia y checklists de verificación.

---

## 1. Problema y objetivo

- **Problema:** Los incidentes diarios (software, hardware, conectividad, aplicaciones y servicios) se registran sin aprovechar el historial, lo que provoca retrabajo técnico, desconocimiento de causas raíz y ausencia de consulta ágil de soluciones verificadas.
- **Objetivo:** Centralizar incidentes (RF01), gestionar artículos verificados (RF02), generar análisis e indicadores reales sobre el histórico (RF06–RF07) y ofrecer asistencia inteligente trazable con RAG y evaluación de utilidad (RF03–RF05, RF08).

---

## 2. Arquitectura obligatoria

```text
Frontend (HTML/CSS/JS)
   │
   ▼  (Solo API REST)
Backend (Spring Boot) ──────────────────────┐
   │                                        │
   ▼                                        ▼
Base Relacional (PostgreSQL/MySQL)      n8n (Flujos 1 y 2)
   ▲  (Validación fuente de verdad)         │
   └────────────────────────────────────────┼──► Qdrant (Vectores)
                                            └──► Google Gemini (Embeddings + RAG)
```

### Reglas arquitectónicas inquebrantables
1. **El Frontend nunca consume directamente** n8n, Qdrant ni Google Gemini.
2. **Toda consulta inteligente pasa por Spring Boot**, que valida entradas, persiste estados y verifica fuentes.
3. **La base relacional es la fuente de verdad:** todo artículo recuperado por Qdrant debe validarse como existente y activo/verificado en la base relacional antes de responder.
4. **Cero cifras inventadas en analítica:** todos los indicadores del dashboard provienen de consultas SQL reproducibles.
5. **Cero secretos en el repositorio:** todas las claves (`GEMINI_API_KEY`, credenciales BD) se gestionan mediante variables de entorno documentadas en `.env.example`.

---

## 3. Mapa de documentación (READMEs por módulo)

Para mantener la documentación modular y fácil de consultar por rol, revisa cada guía según el componente:

| Módulo / Área | Documento | Contenido principal |
|---|---|---|
| **Plan maestro (ROCAV)** | [docs/plan/README.md](docs/plan/README.md) | Inconsistencias/pendientes, etapas 0–6, cronograma relativo, matriz de trazabilidad, riesgos, ajustes y checklist de validación. |
| **Gestión Ágil (SCRUM `NSA`)** | [docs/scrum/README.md](docs/scrum/README.md) | Roles, plan de 3 sprints, historias `NSA-01`–`NSA-10`, tareas por persona `NSA-T01`–`NSA-T26` y lista de evidencias. |
| **Backend (Spring Boot)** | [backend/README.md](backend/README.md) | Capas, entidades JPA mínimas, reglas de negocio, cliente hacia n8n, fragmentos de DTO/Service y evidencias Swagger/Postman. |
| **Frontend (HTML/CSS/JS)** | [frontend/README.md](frontend/README.md) | Vistas por RF, consumo exclusivo de Spring Boot, renderizado de citas RAG, calificación 1–5 y gráficos del dashboard. |
| **Base de datos y Analítica** | [database/README.md](database/README.md) | Modelo relacional, FKs e índices justificados, datos sintéticos, indicadores SQL (RF06/RF07) y verificación. |
| **Automatización e IA (n8n)** | [n8n/README.md](n8n/README.md) | Flujos 1 (Indexación) y 2 (RAG), configuración Gemini (`task_type`, dimensiones), Qdrant y calibración del umbral. |
| **Infraestructura y Docker** | [infra/README.md](infra/README.md) | Orquestación con Docker Compose, redes, volúmenes, variables `.env.example` y orden de arranque. |
| **Pruebas y Entregables QA** | [docs/testing/README.md](docs/testing/README.md) | Protocolo de las 10 pruebas funcionales obligatorias, manejo de fallos, reporte de pruebas e informe analítico. |
| **Git, Ramas y `AI_USAGE.md`** | [docs/git-workflow/README.md](docs/git-workflow/README.md) | Flujo de ramas, commits progresivos, PRs, evidencia de participación individual y guía para `AI_USAGE.md`. |

---

## 4. Stack tecnológico acordado

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Frontend | HTML, CSS, JavaScript | Formularios, reportes, asistente RAG y visualización |
| Backend | Spring Boot | API REST, validaciones, DTO, seguridad de arquitectura y lógica de negocio |
| Base relacional | PostgreSQL o MySQL *(confirmar elección)* | Incidentes, usuarios, artículos, historial IA y calificaciones |
| Base vectorial | Qdrant | Almacenamiento y búsqueda por similitud de embeddings |
| Automatización | n8n | Flujo 1 (Indexación) y Flujo 2 (RAG) |
| Modelos de IA | Google Gemini | Embeddings (`RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY`) y generación RAG |
| Analítica | SQL + Gráficos JS | Indicadores verificables y tendencias históricas |
| Infraestructura | Docker Compose | Despliegue reproducible de servicios |

---

## 5. Flujo de arranque recomendado para el equipo

1. Leer el plan completo en [docs/plan/README.md](docs/plan/README.md) y resolver con el profesor los puntos marcados como `[PENDIENTE]`.
2. Configurar la estrategia de ramas y crear `AI_USAGE.md` siguiendo [docs/git-workflow/README.md](docs/git-workflow/README.md).
3. Preparar variables de entorno y contenedores base siguiendo [infra/README.md](infra/README.md).
4. Ejecutar las etapas en orden, validando cada una con los criterios de [docs/testing/README.md](docs/testing/README.md) antes de avanzar.
