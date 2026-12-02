# Base de datos — Next Support

> **Motor obligatorio:** PostgreSQL 16. **Acceso:** SQL parametrizado mediante el driver `postgres` (Postgres.js). **No se usará Prisma ni otro ORM.**
>
> **Fuente de verdad del modelo físico:** [`database/schema.sql`](../../database/schema.sql). Los datos sintéticos están en [`database/seed.sql`](../../database/seed.sql). Ambos archivos describen PostgreSQL y el modelo de nueve entidades que se usa en esta documentación.

## 1. Alcance y convenciones

Este documento describe el modelo relacional propuesto para Next Support y sirve de referencia para requisitos, reglas de negocio y contrato de API. Las tablas, nombres de columnas, claves foráneas, restricciones e índices deben mantenerse alineados con `database/schema.sql`.

- PostgreSQL es la fuente de verdad relacional; Qdrant solo sirve para recuperar candidatos semánticos.
- Los identificadores y nombres de columnas SQL usan `snake_case`; la API puede exponer DTOs en `camelCase`.
- Las relaciones se implementan con claves foráneas y `ON DELETE RESTRICT` cuando se requiere conservar historial.
- Las consultas de aplicación deben parametrizar valores. Los cambios al esquema se mantienen como SQL versionado; no se modela ni genera esquema con ORM.
- `schema.sql` define la línea base; `database/migrations/NNN_*.sql` contiene cambios incrementales versionados y `schema_migrations` registra cuáles se aplicaron. `seed.sql` carga datos de desarrollo.

## 2. Migraciones

`npm run db:migrate` aplica la línea base y las migraciones pendientes en orden, una sola vez y bajo un bloqueo asesor de PostgreSQL. En una base existente sin historial, registra la línea base cuando están presentes las nueve tablas; si detecta un esquema parcial, se detiene para evitar cambios ambiguos. La migración `002_timestamps_and_seed_hashes.sql` convierte los campos de creación heredados interpretando sus fechas sin zona como UTC y corrige los hashes de artículos de demostración.

## 3. Entidades

El modelo relacional tiene nueve tablas. Se mantienen las entidades de dominio ya propuestas y se incluyen `areas` para la relación organizacional del usuario y `usuario_id` en `calificaciones` para identificar quién calificó.

| Tabla / entidad | Propósito y campos principales | Integridad definida en PostgreSQL |
|---|---|---|
| `areas` | Área organizacional: `id`, `nombre`, `descripcion`, `activo`, `creado_en`. | `nombre` único; `activo` por defecto verdadero. |
| `usuarios` | Cuenta: `nombre`, `correo`, `password_hash`, `rol`, `area_id`, `activo`, `creado_en`. | Correo único y en minúsculas; rol `ADMINISTRADOR` o `USUARIO`; FK a `areas`. |
| `categorias` | Catálogo de incidentes: `nombre`, `descripcion`. | `nombre` único. |
| `incidentes` | Reporte: título, descripción, categoría, prioridad, estado, fechas y usuario responsable. | FKs a categoría y usuario; prioridad y estado restringidos; fecha de resolución no anterior a creación y obligatoria para estados `RESUELTO`/`CERRADO`. |
| `articulos_conocimiento` | Solución técnica: título, problema, síntomas, causa, solución, fechas, banderas de estado, hash, fecha de indexación y autor. | FK a usuario autor; hash único; fecha de actualización no anterior a creación. |
| `consultas_ia` | Consulta asociada a incidente y usuario, pregunta, fecha y estado. | FKs a incidente y usuario; estado restringido a `PENDIENTE`, `RESPONDIDA`, `SIN_RESULTADOS` o `ERROR`. |
| `respuestas_ia` | Texto y fecha de respuesta de una consulta. | FK a consulta; una respuesta como máximo por consulta. |
| `fuentes_respuesta` | Artículos usados para fundamentar una respuesta y su similitud. | FKs a respuesta y artículo; similitud entre 0 y 1; artículo no repetido dentro de la misma respuesta. |
| `calificaciones` | Puntuación, comentario, fecha y usuario que califica una respuesta. | FKs a respuesta y usuario; puntuación de 1 a 5; una calificación por usuario y respuesta. |

### 2.1 Relaciones

```text
areas 1 ─── N usuarios
usuarios 1 ─── N incidentes
categorias 1 ─── N incidentes
usuarios 1 ─── N consultas_ia
incidentes 1 ─── N consultas_ia
consultas_ia 1 ─── 0..1 respuestas_ia
respuestas_ia 1 ─── N fuentes_respuesta
articulos_conocimiento 1 ─── N fuentes_respuesta
respuestas_ia 1 ─── N calificaciones
usuarios 1 ─── N calificaciones
usuarios 1 ─── N articulos_conocimiento (autor)
```

`categorias` clasifica incidentes; `areas` representa la unidad organizacional de un usuario. No son el mismo catálogo.

## 3. Reglas que deben reflejarse en SQL y servicios

1. Solo artículos con `activo = TRUE` y `verificado = TRUE` pueden aceptarse como fuentes, aunque Qdrant los devuelva.
2. `consultas_ia.estado` conserva el resultado auditable del proceso. Solo una consulta respondida debe tener una fila en `respuestas_ia`; la relación uno a cero/uno está respaldada por la unicidad de `respuestas_ia.consulta_id`.
3. Una persona puede calificar respuestas distintas, pero no duplicar su calificación sobre una misma respuesta. El índice único es `(usuario_id, respuesta_id)`; una nueva calificación de la misma pareja debe actualizar la fila existente.
4. Un usuario o área inactivos se conservan para el historial. El login y cada petición autenticada requieren que tanto el usuario como su área estén activos.
5. No se devuelve una fila SQL directamente desde la API; los servicios construyen DTOs.

## 4. Índices declarados

`schema.sql` crea índices para filtros analíticos de incidentes (`fecha_creacion`, `categoria_id`, `prioridad`, `estado`), resolución (`estado`, `fecha_resolucion`), incidentes por usuario, selección de artículos elegibles, historial por incidente y fecha, consultas por usuario, y búsqueda de fuentes por artículo. Las restricciones `UNIQUE` también crean índices únicos para sus claves.

## 5. Uso del esquema y seed

La inicialización documentada para una base PostgreSQL vacía es:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/schema.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/seed.sql
```

`seed.sql` comienza con `TRUNCATE ... RESTART IDENTITY CASCADE`; por tanto, es un seed destructivo para las tablas incluidas y debe usarse solo en una base de desarrollo o de pruebas que se pueda limpiar.

Los `password_hash` del seed son hashes bcrypt de la contraseña de demostración `NextSupport#2026`. Son credenciales solo para desarrollo y no deben usarse en producción.

## 6. Verificación del modelo

Ejecutar en PostgreSQL después de cargar el esquema y el seed:

```sql
-- Nueve tablas esperadas
SELECT COUNT(*)
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';

-- Usuarios sin área válida
SELECT COUNT(*)
FROM usuarios u LEFT JOIN areas a ON a.id = u.area_id
WHERE a.id IS NULL;

-- Calificaciones duplicadas por persona y respuesta
SELECT usuario_id, respuesta_id, COUNT(*)
FROM calificaciones
GROUP BY usuario_id, respuesta_id
HAVING COUNT(*) > 1;

-- Puntuaciones fuera del rango permitido (debe devolver cero)
SELECT COUNT(*) FROM calificaciones WHERE puntuacion NOT BETWEEN 1 AND 5;
```

La primera consulta debe devolver `9`; las demás deben devolver cero (la consulta de duplicados no debe devolver filas).

## 7. Decisiones abiertas

| Tema | Estado |
|---|---|
| Algoritmo y costo para generar `password_hash` | bcrypt; costo configurable mediante `BCRYPT_ROUNDS` (predeterminado: 10). |
| Sesión, token y autorización por rol | JWT HS256 Bearer, firmado con `JWT_SECRET` y con vigencia configurable mediante `JWT_EXPIRES_IN`; las rutas validan el usuario y su rol. |
| Acceso de usuarios asociados a áreas inactivas | Denegado tanto al iniciar sesión como al validar cada petición autenticada. |
| Historial de calificaciones preexistentes | El esquema actual requiere `usuario_id`; si se importan datos antiguos sin autor, definir el backfill antes de la carga. |
| Migraciones SQL incrementales | Crear y documentar un flujo de migraciones SQL; no introducir Prisma ni otro ORM. |

## 8. Documentos relacionados

- [README principal](../../README.md): stack y uso del repositorio.
- [Requisitos y trazabilidad](../01-requisitos.md): entidades del dominio y requisitos funcionales.
- [Contrato de API](../api-contract.md): DTOs y endpoints.
- [Reglas de negocio](../reglas-negocio.md): reglas aplicadas por servicios y base de datos.
- [Arquitectura](../arquitectura.md): SQL parametrizado, driver `postgres` y límites de las capas.
- [Diagnóstico de brechas](../02-brechas.md): registro histórico de la auditoría previa; las menciones a Prisma documentan el estado de esa fecha, no el stack decidido.
