# Plan de Pruebas, Validación y Entregables de Calidad

Este documento define el protocolo de validación de la **Sección V**, las **10 pruebas funcionales obligatorias (Sección C.12)** y la estructura de los informes finales de entrega.

---

## 1. Procedimiento de validación por etapa

1. Cada etapa se valida ejecutando sus criterios de aceptación y pruebas asignadas.
2. **Si la prueba pasa:** se guarda la evidencia (captura de UI/Swagger/Postman, salida SQL y hash de commit o link de PR).
3. **Si la prueba falla:**
   - Documentar el fallo observado (entrada, salida real vs esperada).
   - Registrar un **AJUSTE** con causa raíz y acción correctiva en [docs/plan/README.md](../plan/README.md).
   - Corregir en una rama `fix/*` y volver a validar hasta aprobar.

---

## 2. Protocolo de las 10 pruebas funcionales obligatorias

| # | Prueba obligatoria | Etapa | Precondición | Pasos resumidos | Resultado esperado y evidencia |
|---|---|---|---|---|---|
| **1** | Incidente de conectividad → solución RAG | Etapa 4 / 6 | Artículos de conectividad activos/verificados e indexados en Qdrant | Registrar incidente de red/conectividad y consultar asistente RAG | Estado `RESPONDIDA`, solución coherente, pasos, >= 1 fuente citada con similitud >= umbral. Evidencia: JSON Postman + captura UI + fila en `consultas_ia` y `fuentes_respuesta`. |
| **2** | Error de ejecución de aplicación → verificar artículos recuperados | Etapa 4 / 6 | Artículos de errores de aplicación indexados | Enviar consulta describiendo error de ejecución | Devuelve entre 3 y 5 (o las disponibles sobre umbral) fuentes relevantes del dominio aplicación. Evidencia: payload con IDs y similitudes verificados. |
| **3** | Incidente sin información suficiente → no inventar soluciones | Etapa 4 / 6 | Consulta sobre problema inexistente en la base de conocimiento | Enviar consulta de tema no documentado | Estado `SIN_RESULTADOS`; mensaje explícito indicando falta de fuentes; sin texto inventado. Evidencia: JSON respuesta + fila `consultas_ia` (`SIN_RESULTADOS`). |
| **4** | Consultar incidentes por categoría y verificar contra BD | Etapa 2 / 6 | Incidentes cargados en varias categorías | Filtrar por una categoría en API/UI y ejecutar `SELECT` equivalente | Mismo listado y conteo exacto entre UI/API y consulta SQL directa. Evidencia: captura API/UI + salida SQL. |
| **5** | Visualizar evolución semanal y comprobarla con SQL | Etapa 5 / 6 | Datos distribuidos en >= 4 semanas | Abrir dashboard, aplicar rango de fechas y comparar gráfica semanal | Cada punto semanal en la gráfica coincide 1:1 con `DATE_TRUNC('week', ...)` en SQL. Evidencia: captura gráfica + salida SQL. |
| **6** | Desactivar artículo y verificar exclusión como fuente | Etapa 4 / 6 | Artículo previamente recuperable en Prueba #1 o #2 | Desactivar el artículo (`activo = false`) y repetir la misma consulta | El artículo desactivado **no aparece** en las fuentes; si era la única fuente, responde `SIN_RESULTADOS`. Evidencia: `UPDATE`/PATCH + nueva respuesta RAG. |
| **7** | Descripción vacía → no ejecuta flujo inteligente | Etapa 4 / 6 | Endpoint y UI activos | Enviar descripción vacía `""` o espacios `"   "` al endpoint `/api/asistente/consultar` | Spring Boot rechaza con HTTP 400; en el historial de ejecuciones de n8n no aparece nueva ejecución. Evidencia: respuesta HTTP 400 + captura historial n8n. |
| **8** | Simular fallo del servicio de embeddings y verificar manejo | Etapa 4 / 6 | Apagar Qdrant/n8n o usar URL/API key inválida temporalmente en entorno local | Ejecutar consulta RAG desde backend/UI | Backend registra `ConsultaIA` con estado `ERROR` y devuelve respuesta controlada sin caída del servidor. Evidencia: fila `ERROR` en BD + respuesta HTTP controlada. |
| **9** | Consultar historial de asistencias de un incidente | Etapa 4 / 6 | Incidente con al menos 2 consultas previas | Consultar endpoint/vista de historial del incidente | Lista cronológica con pregunta, estado, respuesta y fuentes asociadas. Evidencia: respuesta JSON / captura UI. |
| **10** | Calificar una respuesta y verificar persistencia | Etapa 4 / 6 | Respuesta IA en estado `RESPONDIDA` | Enviar puntuación `1..5` y comentario; recargar historial y KPI | Registro guardado en `calificaciones` con FK a `respuestas_ia` y reflejado en el KPI promedio. Evidencia: `SELECT` en `calificaciones` + captura UI. |

---

## 3. Estructura de entregables documentales de cierre

### A. Documento de pruebas (`docs/testing/reporte-pruebas.md` o PDF)
- Entorno probado (commit, versión Docker).
- Tabla de calibración del umbral de similitud (5 consultas con cobertura vs 5 sin cobertura).
- Evidencia de cada una de las 10 pruebas (captura + request/response + verificación SQL).
- Evidencia de inspección de red del navegador demostrando que el Frontend solo consulta a Spring Boot.

### B. Informe de análisis de datos (`docs/analitica/informe-analisis.md` o PDF)
Debe contener obligatoriamente:
1. Listado de indicadores calculados (alineados con la Sección 6 confirmada).
2. Consultas SQL exactas ejecutadas y capturas/tablas de resultados.
3. Interpretación técnica de los resultados (tendencias, cuellos de botella, categorías críticas).
4. **Al menos tres (3) conclusiones respaldadas directamente por evidencia numérica** de las consultas (ej. porcentaje exacto, promedio de horas, variación semanal).
