# Reporte consolidado de pruebas funcionales

Backend Next Support · cierre de implementación · 30/11/2026

| ID | Prueba | Estado | Evidencia |
|---|---|---|---|
| TF-01 | Incidente de conectividad y soluciones RAG relevantes | **Parcial**: el backend registra el incidente y persiste respuesta/fuentes con n8n simulado; la relevancia semántica real depende de Qdrant/Gemini y queda pendiente de E2E | `pruebas-backend.md`, `analitica.md` |
| TF-02 | Error de aplicación y artículos recuperados | **Parcial**: misma razón que TF-01; la revalidación de fuentes contra PostgreSQL está probada | `pruebas-backend.md` |
| TF-03 | Consulta sin información suficiente | **Aprobada a nivel de servicio**: `SIN_RESULTADOS` sin crear `RespuestaIA` (prueba unitaria y mock) | `ci.md` |
| TF-04 | Incidentes filtrados por categoría vs SQL | **Aprobada** | `analitica.md` |
| TF-05 | Evolución semanal vs `DATE_TRUNC` | **Aprobada** | `analitica.md` |
| TF-06 | Artículo desactivado no se usa como fuente | **Aprobada** | `pruebas-backend.md` |
| TF-07 | Descripción vacía no ejecuta el flujo | **Aprobada** | `pruebas-backend.md` |
| TF-08 | Fallo de embeddings manejado, consulta en `ERROR` | **Aprobada** (n8n detenido → 502 controlado, fila `ERROR`) | `pruebas-backend.md` |
| TF-09 | Historial de asistencias por incidente | **Aprobada** | `pruebas-backend.md` |
| TF-10 | Calificación 1–5 persistida | **Aprobada** (UPSERT por usuario y respuesta) | `pruebas-backend.md` |

## Verificaciones técnicas adicionales

| ID | Verificación | Estado | Evidencia |
|---|---|---|---|
| V-01 | El frontend solo llama a `/api/*`; no hay claves en el navegador | **Aprobada por diseño**: CORS, cabeceras de seguridad y todas las integraciones viven en el backend | `src/app.js`, `src/config/env.js` |
| V-02 | Escaneo de secretos | **Aprobada**: `.env` está en `.gitignore`; solo se versiona `.env.example` | `.gitignore`, `.env.example` |
| V-03 | Idempotencia de indexación | **Parcial**: se envía `contenidoHash` y `elegible` al Flujo 1; la deduplicación final ocurre en n8n/Qdrant | `services/articulos.service.js` |
| V-04 | Cotejo SQL de cada KPI | **Aprobada** | `analitica.md` |

## Conclusión

- `npm run lint` y `npm test` pasan (40 pruebas en la rama de arreglos).
- El flujo HTTP completo (incidentes, artículos, reindexación, RAG, historial,
  calificación y analítica) funciona contra PostgreSQL con n8n simulado.
- Las pruebas TF-01, TF-02 y V-03 requieren el stack real de n8n + Qdrant + Gemini
  para validar relevancia semántica e idempotencia de vectores; el backend ya expone
  los contratos y la revalidación que esas pruebas necesitan.
