# Base de datos — Next Support

> **Documento:** modelo relacional de referencia para el backend.
> **Fuente de verdad del esquema en este repositorio:** [`database/schema.sql`](../../database/schema.sql); los datos sintéticos están en [`database/seed.sql`](../../database/seed.sql). No hay `prisma/schema.prisma` ni migraciones Prisma en el estado actual del repositorio.
> **Estado:** el DDL y el seed incorporan áreas normalizadas, usuarios activos con credenciales y calificaciones únicas por usuario/respuesta. `docs/02-brechas.md` es un diagnóstico histórico del 29/11/2026 y describe el estado anterior a esta alineación.

---

## 1. Alcance

Este README concentra las decisiones de base de datos que no deben quedar dispersas entre el contrato de API, las reglas de negocio y el README principal:

1. cómo se representan las **áreas** y los **usuarios** para un login;
2. qué significa que un usuario o un área estén **activos**;
3. cómo se garantiza que un usuario califique **muchas respuestas distintas**, pero **solo una vez la misma respuesta**;
4. cómo se representa el modelo en el DDL y cómo verificar que quedó aplicado.

No reemplaza al contrato de API ni a las reglas de negocio. Cuando una decisión afecta al contrato HTTP, se marca para que se cierre en T4.

---

## 2. Estado actual vs. modelo objetivo

| Tema | Estado actual en `database/schema.sql` | Modelo definido |
|---|---|---|
| Usuarios | `usuarios.area_id` referencia `areas`; tiene `activo`, `password_hash` y `rol`. | Coincide con el modelo definido en este documento. |
| Áreas | Tabla `areas` con `id`, `nombre`, `descripcion`, `activo` y `creado_en`. | Coincide con el modelo definido en este documento. |
| Calificaciones | Incluye `usuario_id` y `UNIQUE (usuario_id, respuesta_id)`. | Coincide; seed actual no incluye calificaciones de ejemplo. |
| Login | El esquema contiene credenciales, estado y rol; la API no implementa autenticación. | Persistencia preparada; mecanismo de sesión/token sigue `[DECISIÓN EQUIPO]`. |

> **Importante:** `categorias` y `areas` son cosas distintas. `categorias` clasifica el tipo de incidente (Conectividad, Software, Hardware, etc.); `areas` es el área organizacional del usuario (Soporte Nivel 1, Infraestructura, Redes, etc.).

---

## 3. Modelo objetivo

### 3.1 `areas`

| Columna | Tipo | Restricción | Uso |
|---|---|---|---|
| `id` | `BIGSERIAL` / `BigInt` | PK | Identificador. |
| `nombre` | `VARCHAR(80)` | `NOT NULL`, `UNIQUE` | Nombre visible del área. |
| `descripcion` | `TEXT` | `NULL` | Descripción opcional. |
| `activo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Un área inactiva no se ofrece para nuevas asignaciones. |
| `creado_en` | `TIMESTAMP(3)` | `NOT NULL DEFAULT now()` | Auditoría. |

**Regla:** un área con `activo = false` conserva los usuarios e incidentes históricos, pero no debe aparecer en los catálogos de alta ni aceptar nuevas asignaciones. `[DECISIÓN EQUIPO]` confirmar si los usuarios de un área inactiva también quedan bloqueados para login.

### 3.2 `usuarios`

| Columna | Tipo | Restricción | Uso |
|---|---|---|---|
| `id` | `SERIAL` / `Int` | PK | Identificador. |
| `nombre` | `VARCHAR(120)` | `NOT NULL` | Nombre visible. |
| `correo` | `VARCHAR(160)` | `NOT NULL`, `UNIQUE` | Identificador de login. |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Hash de contraseña; nunca texto plano. |
| `rol` | `VARCHAR(30)` | `NOT NULL` | Rol de autorización; catálogo pendiente. |
| `area_id` | `BIGINT` | `NOT NULL`, FK `areas(id)`, `ON DELETE RESTRICT` | Área organizacional. |
| `activo` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Solo usuarios activos pueden iniciar sesión. |
| `creado_en` | `TIMESTAMP(3)` | `NOT NULL DEFAULT now()` | Auditoría. |

**Reglas de login**

1. El login busca por `correo` y exige `usuarios.activo = true`.
2. La contraseña se verifica contra `password_hash`; el algoritmo y el costo se deciden en T4/T10. `[DECISIÓN EQUIPO]`
3. El rol define qué operaciones puede ejecutar el usuario. La lista de roles no está cerrada. `[DECISIÓN EQUIPO]`
4. El área debe existir; si `areas.activo = false`, la política de login queda pendiente. `[DECISIÓN EQUIPO]`
5. El token o la sesión no se guardan en texto plano. Su mecanismo (JWT, cookie de sesión o tabla de sesiones) queda `[DECISIÓN EQUIPO]`.

> **Migración:** los usuarios actuales no tienen contraseña. Para no romper los datos existentes, `password_hash` puede ser nullable durante la migración y pasar a `NOT NULL` cuando todos los usuarios tengan credenciales. `[DECISIÓN EQUIPO]`

### 3.3 `calificaciones`

| Columna | Tipo | Restricción | Uso |
|---|---|---|---|
| `id` | `BIGSERIAL` / `BigInt` | PK | Identificador. |
| `respuesta_id` | `BIGINT` | `NOT NULL`, FK `respuestas_ia(id)`, `ON DELETE RESTRICT` | Respuesta calificada. |
| `usuario_id` | `BIGINT` | `NOT NULL`, FK `usuarios(id)`, `ON DELETE RESTRICT` | Usuario que califica. |
| `puntuacion` | `SMALLINT` | `NOT NULL`, `CHECK 1..5` | Utilidad percibida. |
| `comentario` | `TEXT` | `NULL` | Comentario opcional. |
| `fecha` | `TIMESTAMP(3)` | `NOT NULL DEFAULT now()` | Fecha de la última calificación. |

**Regla de unicidad**

- Un usuario **puede** calificar respuestas distintas: no hay unicidad por `usuario_id` sola.
- Un usuario **no puede** tener dos filas para la misma `respuesta_id`.
- Restricción: `UNIQUE (usuario_id, respuesta_id)`.
- Si el usuario vuelve a calificar la misma respuesta, **no se inserta otra fila**: se actualiza la existente (`puntuacion`, `comentario`, `fecha`).

```sql
CREATE UNIQUE INDEX calificaciones_usuario_respuesta_key
  ON calificaciones (usuario_id, respuesta_id);
```

**Upsert esperado**

```sql
INSERT INTO calificaciones (respuesta_id, usuario_id, puntuacion, comentario)
VALUES ($1, $2, $3, $4)
ON CONFLICT (usuario_id, respuesta_id)
DO UPDATE SET
  puntuacion = EXCLUDED.puntuacion,
  comentario = EXCLUDED.comentario,
  fecha = now();
```

**Consecuencia en el contrato HTTP:** el segundo `POST /api/respuestas/:id/calificaciones` del mismo usuario debe actualizar, no duplicar. El código HTTP (`200` o `201`) y la forma de identificar al usuario autenticado se cierran en T4. `[DECISIÓN EQUIPO]`

---

## 4. Relaciones del modelo completo

Con `areas` y `usuarios.area_id`, el modelo queda así:

```text
areas 1 ─── N usuarios
usuarios 1 ─── N incidentes
categorias 1 ─── N incidentes
incidentes 1 ─── N consultas_ia
consultas_ia 1 ─── 1 respuestas_ia
respuestas_ia 1 ─── N fuentes_respuesta
articulos_conocimiento 1 ─── N fuentes_respuesta
respuestas_ia 1 ─── N calificaciones
usuarios 1 ─── N calificaciones
```

Las 8 tablas actuales se mantienen. `areas` se agrega como novena tabla y `calificaciones` gana la FK a `usuarios`.

---

## 5. DDL propuesto

El siguiente DDL es una **propuesta de migración**, no el estado actual del repositorio. Debe convertirse en una migración de Prisma antes de aplicarse.

```sql
CREATE TABLE areas (
  id          SERIAL PRIMARY KEY,
  nombre      VARCHAR(80) NOT NULL UNIQUE,
  descripcion TEXT,
  activo      BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en   TIMESTAMP(3) NOT NULL DEFAULT now()
);

ALTER TABLE usuarios
  ADD COLUMN area_id INT,
  ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN password_hash VARCHAR(255),
  ADD COLUMN rol VARCHAR(30);

-- Backfill: crear un área por cada valor distinto de usuarios.area.
INSERT INTO areas (nombre)
SELECT DISTINCT area FROM usuarios WHERE area IS NOT NULL
ON CONFLICT (nombre) DO NOTHING;

UPDATE usuarios u
SET area_id = a.id
FROM areas a
WHERE a.nombre = u.area;

ALTER TABLE usuarios
  ALTER COLUMN area_id SET NOT NULL,
  ADD CONSTRAINT usuarios_area_id_fkey
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE RESTRICT;

ALTER TABLE calificaciones
  ADD COLUMN usuario_id INT;

-- La columna no puede ser NOT NULL hasta definir cómo se backfillean
-- las calificaciones históricas que no tienen usuario.
ALTER TABLE calificaciones
  ADD CONSTRAINT calificaciones_usuario_id_fkey
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE RESTRICT;

CREATE UNIQUE INDEX calificaciones_usuario_respuesta_key
  ON calificaciones (usuario_id, respuesta_id);
```

**Orden de migración recomendado**

1. Crear `areas` y backfillear desde `usuarios.area`.
2. Agregar `usuarios.area_id`, migrar y recién después eliminar `usuarios.area`.
3. Agregar `usuarios.activo`, `password_hash` y `rol`.
4. Agregar `calificaciones.usuario_id`; definir el backfill de filas históricas.
5. Crear el índice único cuando no existan duplicados `(usuario_id, respuesta_id)`.

---

## 6. Verificación

| Verificación | Consulta | Resultado esperado |
|---|---|---|
| Usuarios activos | `SELECT COUNT(*) FROM usuarios WHERE activo = true;` | Mayor o igual a 1 para operar. |
| Áreas activas | `SELECT COUNT(*) FROM areas WHERE activo = true;` | Mayor o igual a 1 para operar. |
| Sin áreas huérfanas | `SELECT COUNT(*) FROM usuarios u LEFT JOIN areas a ON a.id = u.area_id WHERE a.id IS NULL;` | `0`. |
| Sin calificaciones duplicadas | `SELECT usuario_id, respuesta_id, COUNT(*) FROM calificaciones GROUP BY usuario_id, respuesta_id HAVING COUNT(*) > 1;` | `0` filas. |
| Puntuación válida | `SELECT COUNT(*) FROM calificaciones WHERE puntuacion NOT BETWEEN 1 AND 5;` | `0`. |

---

## 7. Decisiones abiertas

| Tema | Marcador | Qué falta |
|---|---|---|
| Algoritmo de hash de contraseña | `[DECISIÓN EQUIPO]` | Elegir Argon2id o bcrypt y fijar el costo. |
| Catálogo de roles | `[DECISIÓN EQUIPO]` | Definir si son `ADMIN`, `TECNICO`, `USUARIO` u otro conjunto. |
| Sesión o token | `[DECISIÓN EQUIPO]` | Definir JWT, cookie de sesión o tabla de sesiones. |
| Login de usuarios de áreas inactivas | `[DECISIÓN EQUIPO]` | Permitir o bloquear el acceso cuando `areas.activo = false`. |
| Backfill de `calificaciones.usuario_id` | `[DECISIÓN EQUIPO]` | Asignar un usuario por defecto o dejar la columna nullable para datos históricos. |
| Código HTTP del upsert de calificación | `[DECISIÓN EQUIPO]` | `200` para actualización o mantener `201` en ambos casos. |
| Implementación en Prisma | `[PENDIENTE]` | Llevar este modelo a `schema.prisma`, migración, seed y servicios. |

---

## 8. Relación con otros documentos

- [README principal](../../README.md): stack, arranque y endpoints.
- [Contrato de API](../api-contract.md): forma de los endpoints y errores.
- [Reglas de negocio](../reglas-negocio.md): reglas que el backend aplica.
- [Diagnóstico de brechas](../02-brechas.md): estado anterior del repositorio; este README define el modelo objetivo posterior.
