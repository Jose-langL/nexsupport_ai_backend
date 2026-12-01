# Evidencia de integridad SQL (BE-DB-06)

Ejecutado tras `npm run db:migrate` y `npm run db:seed` sobre PostgreSQL 18.6.

## Conteos del seed

```sql
SELECT
  (SELECT count(*) FROM areas)                  AS areas,
  (SELECT count(*) FROM usuarios)               AS usuarios,
  (SELECT count(*) FROM categorias)             AS categorias,
  (SELECT count(*) FROM incidentes)             AS incidentes,
  (SELECT count(*) FROM articulos_conocimiento) AS articulos,
  (SELECT count(*) FROM consultas_ia)           AS consultas,
  (SELECT count(*) FROM respuestas_ia)          AS respuestas,
  (SELECT count(*) FROM fuentes_respuesta)      AS fuentes,
  (SELECT count(*) FROM calificaciones)         AS calificaciones;
```

```text
areas | usuarios | categorias | incidentes | articulos | consultas | respuestas | fuentes | calificaciones
    6 |        8 |          5 |         36 |        14 |         0 |          0 |       0 |              0
```

## Invariantes

```sql
-- Artículos elegibles para RAG
SELECT count(*) FROM articulos_conocimiento WHERE activo AND verificado;
-- 12

-- Estados finales con fecha de resolución obligatoria
SELECT count(*) FROM incidentes
WHERE estado IN ('RESUELTO','CERRADO') AND fecha_resolucion IS NULL;
-- 0

-- La fecha de resolución nunca es anterior a la de creación
SELECT count(*) FROM incidentes
WHERE fecha_resolucion IS NOT NULL AND fecha_resolucion < fecha_creacion;
-- 0

-- Huérfanos (deben ser 0 por las claves foráneas)
SELECT count(*) FROM incidentes i
LEFT JOIN categorias c ON c.id = i.categoria_id WHERE c.id IS NULL;
-- 0

SELECT count(*) FROM incidentes i
LEFT JOIN usuarios u ON u.id = i.usuario_id WHERE u.id IS NULL;
-- 0

SELECT count(*) FROM articulos_conocimiento a
LEFT JOIN usuarios u ON u.id = a.autor_id WHERE u.id IS NULL;
-- 0
```

## Plan de ejecución de los KPI

Con 36 filas PostgreSQL usa `Seq Scan`; el objetivo es confirmar que la consulta
agrupa y ordena correctamente y que, al crecer el volumen, los índices de
`incidentes(categoria_id, prioridad, estado, fecha_creacion)` permitan filtrar.

```sql
EXPLAIN ANALYZE
SELECT c.nombre, count(*) AS total
FROM incidentes i
JOIN categorias c ON c.id = i.categoria_id
GROUP BY c.nombre
ORDER BY total DESC;
```

```text
Sort  (cost=12.51..12.60 rows=36 width=186) (actual time=0.101..0.103 rows=5.00 loops=1)
  Sort Key: (count(*)) DESC
  Sort Method: quicksort  Memory: 25kB
  Buffers: shared hit=14
  ->  HashAggregate  (cost=11.22..11.58 rows=36 width=186) (actual time=0.075..0.077 rows=5.00 loops=1)
        Group Key: c.nombre
        ->  Nested Loop  (cost=0.16..11.04 rows=36 width=178) (actual time=0.033..0.062 rows=36.00 loops=1)
              ->  Seq Scan on incidentes i  (cost=0.00..1.36 rows=36 width=8) (actual time=0.010..0.013 rows=36.00 loops=1)
              ->  Memoize  (cost=0.16..1.51 rows=1 width=186) (actual time=0.001..0.001 rows=1.00 loops=36)
                    ->  Index Scan using categorias_pkey on categorias c  (cost=0.15..1.50 rows=1 width=186) (actual time=0.003..0.003 rows=1.00 loops=5)
Planning Time: 0.724 ms
Execution Time: 0.244 ms
```

```sql
EXPLAIN ANALYZE
SELECT date_trunc('week', fecha_creacion) AS semana, count(*)
FROM incidentes
GROUP BY 1 ORDER BY 1;
```

```text
GroupAggregate  (cost=2.38..3.10 rows=36 width=16) (actual time=0.049..0.056 rows=6.00 loops=1)
  Group Key: (date_trunc('week'::text, fecha_creacion))
  ->  Sort  (cost=2.38..2.47 rows=36 width=8) (actual time=0.044..0.046 rows=36.00 loops=1)
        Sort Method: quicksort  Memory: 25kB
        ->  Seq Scan on incidentes  (cost=0.00..1.45 rows=36 width=8) (actual time=0.019..0.031 rows=36.00 loops=1)
Planning Time: 0.074 ms
Execution Time: 0.083 ms
```

**Resultado:** sin huérfanos, sin fechas inválidas y con 12 artículos elegibles.
