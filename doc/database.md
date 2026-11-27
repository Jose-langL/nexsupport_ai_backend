# Base de Datos Relacional y Módulo de Análisis de Datos

La base de datos relacional es la **fuente de verdad** del sistema y el soporte del **módulo de análisis de datos (componente central)**.

> [!WARNING]
> **Pendientes por confirmar con el profesor / equipo:**
> 1. **Motor relacional (`[PENDIENTE]`):** Elegir **PostgreSQL** (recomendado) o **MySQL** antes de iniciar la Etapa 1. Los fragmentos SQL de esta guía usan sintaxis **PostgreSQL**; si se elige MySQL, adaptar funciones de fecha (`DATE_TRUNC` → `DATE_FORMAT`/`YEARWEEK`, `EXTRACT(EPOCH FROM ...)` → `TIMESTAMPDIFF`).
> 2. **Indicadores oficiales de la Sección 6 (`[PENDIENTE]`):** La lista completa no llegó en el documento original. Confirmar con el profesor antes de cerrar el diseño definitivo de endpoints analíticos.
> 3. **Volumen mínimo de datos iniciales de la Sección 9 (`[PENDIENTE]`):** Confirmar si existe una cuota mínima de registros por tabla.

---

## 1. Esquema relacional mínimo e integridad (Sección C.7)

Tablas obligatorias:
- `usuarios (id, nombre, correo, area)` — `UNIQUE(correo)`
- `categorias (id, nombre, descripcion)` — `UNIQUE(nombre)`
- `incidentes (id, titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id)`
- `articulos_conocimiento (id, titulo, problema, sintomas, causa, solucion, fecha_creacion, fecha_actualizacion, activo, verificado, contenido_hash)`
- `consultas_ia (id, incidente_id, pregunta, fecha, estado)`
- `respuestas_ia (id, consulta_id, respuesta, fecha)` — `UNIQUE(consulta_id)`
- `fuentes_respuesta (id, respuesta_id, articulo_id, similitud)`
- `calificaciones (id, respuesta_id, puntuacion, comentario, fecha)` — `CHECK (puntuacion BETWEEN 1 AND 5)`

### Restricciones recomendadas
- `CHECK (fecha_resolucion IS NULL OR fecha_resolucion >= fecha_creacion)` en `incidentes`.
- `CHECK (estado IN ('PENDIENTE', 'RESPONDIDA', 'SIN_RESULTADOS', 'ERROR'))` en `consultas_ia`.
- `CHECK (similitud >= 0 AND similitud <= 1)` en `fuentes_respuesta`.
- Claves foráneas explícitas evitando `ON DELETE CASCADE` destructivo sobre históricos de incidentes o auditoría IA (preferir `ON DELETE RESTRICT`).

---

## 2. Índices justificados

| Tabla | Índice sugerido | Justificación técnica |
|---|---|---|
| `incidentes` | `(fecha_creacion, categoria_id, prioridad, estado)` | Acelera los filtros combinados del dashboard (RF07) y listados de incidentes (RF01). |
| `incidentes` | `(estado, fecha_resolucion)` | Optimiza el cálculo de porcentaje de resolución y tiempo promedio de atención (RF06). |
| `articulos_conocimiento` | `(activo, verificado)` | Acelera tanto la lectura de artículos indexables (Flujo 1) como la validación de fuentes en Flujo 2 / Spring Boot. |
| `consultas_ia` | `(incidente_id, fecha)` | Permite consultar rápidamente el historial de asistencias de un incidente (RF08 / Prueba #9). |
| `fuentes_respuesta` | `(respuesta_id, articulo_id)` | Optimiza el join de fuentes citadas y el análisis de artículos más utilizados. |

---

## 3. Fragmento parcial de DDL (guía para Etapa 1)

```sql
-- FRAGMENTO PARCIAL (PostgreSQL) — El equipo debe completar todas las tablas e índices
CREATE TABLE incidentes (
    id               BIGSERIAL PRIMARY KEY,
    titulo           VARCHAR(200) NOT NULL,
    descripcion      TEXT NOT NULL,
    categoria_id     BIGINT NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    prioridad        VARCHAR(20) NOT NULL CHECK (prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')),
    estado           VARCHAR(20) NOT NULL CHECK (estado IN ('ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO')),
    fecha_creacion   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion TIMESTAMP NULL,
    usuario_id       BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT chk_fechas_incidente CHECK (fecha_resolucion IS NULL OR fecha_resolucion >= fecha_creacion)
);
```

---

## 4. Estrategia de datos sintéticos iniciales (Sección C.11)

Hasta confirmar el mínimo de la Sección 9, diseñar el script `seed.sql` garantizando:
- **Categorías:** al menos 5 (ej. Conectividad, Software, Hardware, Aplicaciones, Servicios).
- **Usuarios:** al menos 6–8 técnicos/solicitantes en distintas áreas.
- **Incidentes:** al menos 30–50 registros distribuidos a lo largo de **4 a 8 semanas** distintas, cubriendo todas las prioridades y estados, con `fecha_resolucion` coherente en los resueltos/cerrados para poder calcular tiempos promedio reales.
- **Artículos de conocimiento:** al menos 12–15 artículos cubriendo las categorías principales, incluyendo al menos **1 o 2 artículos inactivos o no verificados** para poder ejecutar la Prueba Funcional #6 y comprobar que no se indexan ni se usan como fuente.

---

## 5. Módulo de análisis de datos (componente central — RF06 y RF07)

> [!IMPORTANT]
> Los siguientes 7 indicadores cubren los requisitos explícitos de **RF06** y **RF08**. Cuando el profesor entregue la lista definitiva de la Sección 6 (`[PENDIENTE]`), ampliar o ajustar esta tabla antes de implementar los endpoints finales.

### KPI-01: Total de incidentes y distribución por estado / prioridad
- **Fórmula:** Conteo absoluto y porcentaje: `COUNT(*) * 100.0 / SUM(COUNT(*)) OVER ()`.
- **Fuente:** `incidentes`.
- **Visualización:** Tarjetas resumen + gráfico de barras/dona interactivo.
- **Verificación:** Ejecutar la consulta en `psql`/DBeaver con los mismos filtros y comparar contra el JSON de `/api/analitica` y el dashboard.

```sql
-- Fragmento de referencia (aplicar filtros dinámicos de fecha/categoría/prioridad)
SELECT estado, COUNT(*) AS total
FROM incidentes
WHERE fecha_creacion BETWEEN :fechaInicio AND :fechaFin
GROUP BY estado;
```

### KPI-02: Porcentaje de resolución
- **Fórmula:** `(Incidentes con estado IN ('RESUELTO', 'CERRADO') / Total de incidentes en el periodo) * 100`.
- **Fuente:** `incidentes`.
- **Visualización:** Tarjeta KPI porcentual + barra de progreso.
- **Verificación:** Contrastar numerador y denominador con dos `SELECT COUNT(*)` directos.

```sql
SELECT
  COUNT(*) FILTER (WHERE estado IN ('RESUELTO', 'CERRADO')) AS resueltos,
  COUNT(*) AS total,
  ROUND(
    COALESCE(COUNT(*) FILTER (WHERE estado IN ('RESUELTO', 'CERRADO')) * 100.0 / NULLIF(COUNT(*), 0), 0),
    2
  ) AS porcentaje_resolucion
FROM incidentes
WHERE fecha_creacion BETWEEN :fechaInicio AND :fechaFin;
```

### KPI-03: Tiempo promedio de atención / resolución (horas)
- **Fórmula:** Promedio de `(fecha_resolucion - fecha_creacion)` expresado en horas para incidentes resueltos/cerrados con `fecha_resolucion IS NOT NULL`.
- **Fuente:** `incidentes`.
- **Visualización:** Tarjeta KPI en horas + comparativa por categoría o prioridad.
- **Verificación:** Calcular manualmente sobre un subconjunto de 3 incidentes y validar igualdad con el resultado SQL y el endpoint.

```sql
SELECT
  ROUND(AVG(EXTRACT(EPOCH FROM (fecha_resolucion - fecha_creacion)) / 3600.0)::numeric, 2) AS promedio_horas
FROM incidentes
WHERE estado IN ('RESUELTO', 'CERRADO')
  AND fecha_resolucion IS NOT NULL
  AND fecha_creacion BETWEEN :fechaInicio AND :fechaFin;
```

### KPI-04: Evolución semanal de incidentes (Prueba Funcional #5)
- **Fórmula:** Conteo de incidentes agrupado por semana calendario (`DATE_TRUNC('week', fecha_creacion)`).
- **Fuente:** `incidentes`.
- **Visualización:** Gráfico de líneas temporal.
- **Verificación:** Ejecutar consulta SQL semanal y verificar punto por punto en la gráfica del dashboard (Prueba #5).

```sql
SELECT
  DATE_TRUNC('week', fecha_creacion)::date AS semana,
  COUNT(*) AS total_incidentes
FROM incidentes
WHERE fecha_creacion BETWEEN :fechaInicio AND :fechaFin
GROUP BY semana
ORDER BY semana ASC;
```

### KPI-05: Categorías con mayor volumen de problemas
- **Fórmula:** Conteo de incidentes por `categoria_id` ordenado descendentemente + porcentaje sobre el total.
- **Fuente:** `incidentes` JOIN `categorias`.
- **Visualización:** Gráfico de barras horizontales (Top categorías).
- **Verificación:** Contrastar con Prueba #4 (consultar incidentes de una categoría específica).

### KPI-06: Tasa de efectividad del asistente RAG (estados de `ConsultaIA`)
- **Fórmula:** Distribución porcentual de `consultas_ia.estado` (`RESPONDIDA`, `SIN_RESULTADOS`, `ERROR`, `PENDIENTE`).
- **Fuente:** `consultas_ia`.
- **Visualización:** Gráfico circular o barras apiladas.
- **Verificación:** Conteo agrupado en `consultas_ia` tras ejecutar pruebas #1–#8.

### KPI-07: Utilidad promedio percibida (calificaciones 1–5)
- **Fórmula:** `AVG(puntuacion)` y conteo de evaluaciones en `calificaciones`.
- **Fuente:** `calificaciones` JOIN `respuestas_ia`.
- **Visualización:** Indicador promedio (ej. `4.2 / 5`) + histograma 1–5.
- **Verificación:** Insertar o registrar calificación desde UI (Prueba #10) y comprobar actualización inmediata del promedio.
