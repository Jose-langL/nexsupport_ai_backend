# Evidencia de analítica (TF-04, TF-05, V-04)

Datos del seed: 36 incidentes entre agosto y octubre de 2026. Los valores se
obtuvieron con SQL directo y se compararon con los endpoints.

## KPI-01/02/03 — Resumen

```sql
SELECT
  count(*) AS total,
  count(*) FILTER (WHERE estado = 'ABIERTO')      AS abiertos,
  count(*) FILTER (WHERE estado = 'EN_PROGRESO')  AS en_progreso,
  count(*) FILTER (WHERE estado = 'RESUELTO')     AS resueltos,
  count(*) FILTER (WHERE estado = 'CERRADO')      AS cerrados,
  round(100.0 * count(*) FILTER (WHERE estado IN ('RESUELTO','CERRADO')) / count(*), 2)
    AS porcentaje_resolucion,
  round(avg(EXTRACT(EPOCH FROM (fecha_resolucion - fecha_creacion)) / 3600.0), 2)
    AS promedio_horas
FROM incidentes;
```

```text
total | abiertos | en_progreso | resueltos | cerrados | porcentaje_resolucion | promedio_horas
   36 |        4 |           5 |        18 |        9 |                 75.00 |          11.33
```

```bash
curl -sS http://localhost:3000/api/analitica/resumen | jq -c '.data'
```

```json
{"total":36,"abiertos":4,"enProgreso":5,"resueltos":18,"cerrados":9,"porcentajeResolucion":75,"promedioHoras":11.33}
```

**Coincide.** El porcentaje es 75 % y el tiempo promedio 11.33 horas.

## KPI-04 — Tendencia semanal (TF-05)

```sql
SELECT to_char(date_trunc('week', fecha_creacion), 'YYYY-MM-DD') AS semana,
       count(*)
FROM incidentes
GROUP BY 1 ORDER BY 1;
```

```text
2026-09-07 | 6
2026-09-14 | 7
2026-09-21 | 6
2026-09-28 | 6
2026-10-05 | 6
2026-10-12 | 5
```

```bash
curl -sS http://localhost:3000/api/analitica/tendencia-semanal | jq -c '.data'
```

```json
[{"semana":"2026-09-07","total":6},{"semana":"2026-09-14","total":7},{"semana":"2026-09-21","total":6},{"semana":"2026-09-28","total":6},{"semana":"2026-10-05","total":6},{"semana":"2026-10-12","total":5}]
```

**Coincide punto a punto.**

## KPI-05 — Distribución por categoría (TF-04)

```sql
SELECT c.nombre, count(*)
FROM incidentes i
JOIN categorias c ON c.id = i.categoria_id
GROUP BY c.nombre
ORDER BY count(*) DESC, c.nombre ASC;
```

```text
Conectividad | 8
Hardware     | 8
Aplicaciones | 7
Servicios    | 7
Software     | 6
```

```bash
curl -sS http://localhost:3000/api/analitica/por-categoria | jq -c '.data'
```

```json
[{"categoriaId":1,"categoria":"Conectividad","total":8,"porcentaje":22.22},{"categoriaId":3,"categoria":"Hardware","total":8,"porcentaje":22.22},{"categoriaId":4,"categoria":"Aplicaciones","total":7,"porcentaje":19.44},{"categoriaId":5,"categoria":"Servicios","total":7,"porcentaje":19.44},{"categoriaId":2,"categoria":"Software","total":6,"porcentaje":16.67}]
```

**Coincide.** Los porcentajes suman 99.99 por redondeo a dos decimales; cada uno se
calcula con `100 * total / 36`.

## KPI-06 — Efectividad RAG y KPI-07 — Calificaciones

Estado inicial del seed (sin consultas ni calificaciones):

```bash
curl -sS http://localhost:3000/api/analitica/rag
# {"data":[]}

curl -sS http://localhost:3000/api/analitica/calificaciones
# {"data":{"total":0,"promedio":0,"histograma":[{"puntuacion":1,"total":0},...,{"puntuacion":5,"total":0}]}}
```

Tras una consulta respondida y una calificación de 5:

```sql
SELECT estado, count(*) FROM consultas_ia GROUP BY estado;
-- RESPONDIDA | 1

SELECT puntuacion, count(*) FROM calificaciones GROUP BY puntuacion;
-- 5 | 1
```

El endpoint devuelve `promedio: 5` y el histograma con una unidad en la puntuación 5.
No hay valores calculados por IA: todo sale de `consultas_ia` y `calificaciones`.

## Filtros

Los filtros `fechaInicio`/`fechaFin` son inclusivos y se aplican en UTC:
`fecha_creacion >= fechaInicio 00:00:00.000` y `<= fechaFin 23:59:59.999`.
`categoriaId` y `prioridad` se aplican sobre el incidente unido, también en los KPI
de RAG y calificaciones. Un rango invertido devuelve `400 VALIDACION_FALLIDA`.
