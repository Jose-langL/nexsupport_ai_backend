# Next Support — Plataforma de Gestión de Incidentes con Analítica, Búsqueda Semántica y RAG

Sistema web para centralizar incidentes tecnológicos, analizar su comportamiento histórico mediante SQL e indicadores interactivos, y asistir a los técnicos de soporte con recuperación semántica (Qdrant) y respuestas fundamentadas (Google Gemini + RAG) orquestadas desde n8n y protegidas por un backend en **Node.js (Express + `postgres`)**. El backend usará SQL parametrizado y migraciones SQL; no usará Prisma.

> [!IMPORTANT]
> Este repositorio contiene la **implementación del backend en la raíz** y su **documentación técnica en `docs/`**. El backend ya no se plantea en Java/Spring Boot: todo el servidor está definido en JavaScript.

---

## 1. Problema y objetivo

- **Problema:** Los incidentes diarios (software, hardware, conectividad, aplicaciones y servicios) se registran sin aprovechar el historial, lo que provoca retrabajo técnico, desconocimiento de causas raíz y ausencia de consulta ágil de soluciones verificadas.
- **Objetivo:** Centralizar incidentes (RF01), gestionar artículos verificados (RF02), generar análisis e indicadores reales sobre el histórico (RF06–RF07) y ofrecer asistencia inteligente trazable con RAG y evaluación de utilidad (RF03–RF05, RF08).

---

## 2. Arquitectura obligatoria

```text
Frontend (HTML/CSS/JS)
   │
   ▼  (Solo API REST /api/*)
Backend Node.js (Express + postgres.js) ────┐
   │                                        │
   ▼                                        ▼
Base Relacional (PostgreSQL)            n8n (Flujos 1 y 2)
   ▲  (Validación fuente de verdad)         │
   └────────────────────────────────────────┼──► Qdrant (Vectores)
                                            └──► Google Gemini (Embeddings + RAG)
```

### Reglas arquitectónicas inquebrantables
1. **El Frontend nunca consume directamente** n8n, Qdrant ni Google Gemini.
2. **Toda consulta inteligente pasa por el backend Node.js**, que valida entradas, persiste estados y verifica fuentes.
3. **La base relacional es la fuente de verdad:** todo artículo recuperado por Qdrant debe validarse como existente y activo/verificado en la base relacional antes de responder.
4. **Cero cifras inventadas en analítica:** todos los indicadores del dashboard provienen de consultas SQL reproducibles.
5. **Cero secretos en el repositorio:** todas las claves (`GEMINI_API_KEY`, credenciales de BD) se gestionan mediante variables de entorno documentadas en `.env.example`.

---

## 3. Mapa de documentación

| Módulo / Área                  | Documento                              | Contenido principal                                                                             |
| ------------------------------ | -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Backend (Node.js)**          | [README.md](../README.md)              | Stack, estructura, arranque, endpoints y enlaces a la documentación técnica.                    |
| **Requisitos y trazabilidad**  | [01-requisitos.md](01-requisitos.md)   | RF01–RF08, reglas de negocio, pruebas funcionales, RNF y matriz de trazabilidad.                |
| **Diagnóstico de brechas**     | [02-brechas.md](02-brechas.md)         | Inventario de lo existente, brechas, contradicciones y necesidades del frontend.                |
| **Áreas y tareas del backend** | [areas-y-tareas.md](areas-y-tareas.md) | 7 áreas, 48 tareas específicas, asignación por persona, dependencias y criterios de aceptación. |
| **Contrato de API**            | [api-contract.md](api-contract.md)     | Endpoints, ejemplos request/response, paginación y códigos de error.                            |
| **Reglas de negocio**          | [reglas-negocio.md](reglas-negocio.md) | RN-01 a RN-12, capa que las aplica y prueba que las valida.                                     |
| **Arquitectura del backend**   | [arquitectura.md](arquitectura.md)     | Capas, flujo RAG, ADRs, seguridad y despliegue.                                                 |

---

## 4. Stack tecnológico acordado

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Frontend | HTML, CSS, JavaScript | Formularios, reportes, asistente RAG y visualización |
| Backend | **Node.js 20 + Express + `postgres`** | API REST, validaciones con `express-validator`, SQL parametrizado, reglas de negocio y puente exclusivo hacia n8n |
| Base relacional | PostgreSQL 16 | Incidentes, usuarios, artículos, historial IA y calificaciones |
| Base vectorial | Qdrant | Almacenamiento y búsqueda por similitud de embeddings |
| Automatización | n8n | Flujo 1 (Indexación) y Flujo 2 (RAG) |
| Modelos de IA | Google Gemini | Embeddings (`RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY`) y generación RAG |
| Analítica | SQL + Gráficos JS | Indicadores verificables y tendencias históricas |
| Infraestructura | Docker Compose | Despliegue reproducible de servicios |

---

## 5. Flujo de arranque recomendado para el equipo

1. Leer los requisitos y el diagnóstico en [01-requisitos.md](01-requisitos.md) y [02-brechas.md](02-brechas.md); resolver con el profesor los puntos marcados como `[PENDIENTE PROFESOR]`.
2. Revisar las áreas y tareas del backend en [areas-y-tareas.md](areas-y-tareas.md) y asignar responsables.
3. Configurar la estrategia de ramas y registrar el uso de IA en [AI_USAGE.md](../AI_USAGE.md).
4. Preparar variables de entorno y contenedores con las instrucciones de [README.md](../README.md).
5. Levantar el backend y verificar `/api/health`.
6. Validar cada etapa con el [contrato de API](api-contract.md) y las [reglas de negocio](reglas-negocio.md) antes de avanzar.
