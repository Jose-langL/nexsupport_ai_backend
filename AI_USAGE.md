# Registro de uso de IA

Este archivo documenta qué herramientas de IA se usaron, qué se aceptó, qué se corrigió y qué se descartó. Se actualiza al cierre de cada sprint.

## Reglas

1. No se pegan claves, tokens ni datos personales reales en prompts.
2. Toda sugerencia de IA se revisa, se prueba y se entiende antes de integrarse.
3. Si una sugerencia fue incorrecta, se registra para que sirva de aprendizaje.
4. Cada entrada indica autor, sprint, archivo afectado y evidencia (commit/PR).

## Sprint 1

| Fecha | Integrante | Herramienta | Qué se solicitó | Qué se usó | Qué se corrigió o descartó | Evidencia |
|---|---|---|---|---|---|---|
| 29/11/2026 | `[Definir encargado]` | Codex (OpenCode) | Redactar T1 · Requisitos y trazabilidad del backend a partir del enunciado, sin leer el código. | `docs/00-enunciado.txt` (copia literal) y `docs/01-requisitos.md` (RF01–RF08, RN-01–RN-14, TF-01–TF-10, RNF-01–RNF-12, matriz de trazabilidad y preguntas abiertas). | Se dejaron como `[PENDIENTE PROFESOR]` las secciones vacías §3, §4, §6, §8 y §9; no se rellenaron por inferencia. Se marcó la contradicción OpenRouter vs Gemini y Spring Boot/JPA vs Node.js. Se descartó inventar indicadores, volúmenes, modelos y dimensiones. | Rama `docs/requisitos`, commit `docs(backend): documentar requisitos y trazabilidad del enunciado`. |
| 29/11/2026 | `[Definir encargado]` | Codex (OpenCode) | Fase B · Diagnosticar qué existe, qué falta y qué contradice el enunciado, leyendo el repositorio y `docs/`. | `docs/02-brechas.md` (inventario de 20 endpoints y 8 tablas, cobertura RF01–RF08, brechas B-01 a B-36, contradicciones C-01 a C-12 y D-01 a D-08, necesidades del frontend). | Se contrastó T1 con el código y se detectó que DE-01 a DE-03 (sin framework, `pg`, validación propia) no coinciden con Express/Prisma/Zod. Se reportó que `npm test` falla 1 de 19 pruebas y que la cadena Qdrant/Gemini/n8n no está versionada. No se modificó código de aplicación ni se resolvieron contradicciones por inferencia. | Rama `docs/requisitos`, commit `docs(backend): registrar brechas entre el codigo y el enunciado`. |
| 29/11/2026 | `[Definir encargado]` | Codex (OpenCode) | Reestructurar el repositorio para dejar el backend en la raíz y eliminar la documentación global. | Backend movido a la raíz (`src/`, `prisma/`, `tests/`, `docs/`, configuración y contenedores); documentación de `doc/` eliminada; `README.md` raíz reemplazado por el README del backend y la visión general preservada en `docs/00-proyecto.md`. | Se actualizaron las rutas internas de README, `AI_USAGE.md` y `docs/*.md`; se conservó el fallo preexistente de `npm test` (1 de 19) sin ocultarlo. No se modificó código de aplicación. | Working tree, sin commit. |
| 29/11/2026 | `[Definir encargado]` | Codex (OpenCode) | Documentar el login, el campo `activo` en usuarios y áreas, y la unicidad de calificaciones por usuario. | `docs/base-de-datos/README.md` (modelo objetivo, DDL propuesto, reglas de login y unicidad, verificación) y actualización de `README.md` (stack, estructura, endpoints y documento de base de datos). | No se modificó `schema.prisma`, migraciones, seed ni servicios: el documento distingue el estado actual del modelo objetivo. Se dejaron como `[DECISIÓN EQUIPO]` el hash de contraseña, los roles, el mecanismo de sesión y el backfill de calificaciones históricas. | Working tree, sin commit. |

## Sprint 2

| Fecha | Integrante | Herramienta | Qué se solicitó | Qué se usó | Qué se corrigió o descartó | Evidencia |
|---|---|---|---|---|---|---|
| | | | | | | |

## Sprint 3

| Fecha | Integrante | Herramienta | Qué se solicitó | Qué se usó | Qué se corrigió o descartó | Evidencia |
|---|---|---|---|---|---|---|
| | | | | | | |
