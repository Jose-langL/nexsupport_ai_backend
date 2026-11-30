# Modelo de base de datos — Next Support

> **Estado:** modelo objetivo definido por las entidades de `docs/02-brechas.md` y el DDL acordado para el proyecto.
> **Motor:** PostgreSQL.
> **Alcance:** describe las ocho tablas, sus columnas, restricciones y relaciones. No afirma que este modelo ya esté aplicado en migraciones o Prisma.

## 1. Entidades y reglas

### `usuarios`

Almacena las cuentas y su área como texto. El correo es único y debe persistirse en minúsculas. `password_hash` contiene únicamente el hash de la contraseña; `rol` admite `ADMINISTRADOR` o `USUARIO` y por defecto es `USUARIO`. `activo` permite deshabilitar cuentas sin eliminarlas.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `nombre` | `VARCHAR(100)` | NOT NULL |
| `correo` | `VARCHAR(150)` | NOT NULL, único, minúsculas |
| `password_hash` | `VARCHAR(100)` | NOT NULL |
| `rol` | `VARCHAR(20)` | NOT NULL, default `USUARIO`; `ADMINISTRADOR` o `USUARIO` |
| `area` | `VARCHAR(100)` | NOT NULL, texto libre |
| `activo` | `BOOLEAN` | NOT NULL, default `TRUE` |
| `fecha_creacion` | `TIMESTAMPTZ` | NOT NULL, default `CURRENT_TIMESTAMP` |

### `categorias`

Catálogo de categorías de incidentes. `nombre` es único.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `nombre` | `VARCHAR(80)` | NOT NULL, único |
| `descripcion` | `TEXT` | Opcional |

### `incidentes`

Cada incidente pertenece a una categoría y a un usuario. Las referencias usan `ON DELETE RESTRICT` para conservar la integridad histórica. Los estados `RESUELTO` y `CERRADO` requieren fecha de resolución.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `titulo` | `VARCHAR(200)` | NOT NULL |
| `descripcion` | `TEXT` | NOT NULL |
| `categoria_id` | `BIGINT` | NOT NULL, FK `categorias(id)` |
| `prioridad` | `VARCHAR(20)` | `BAJA`, `MEDIA`, `ALTA` o `CRITICA` |
| `estado` | `VARCHAR(20)` | `ABIERTO`, `EN_PROGRESO`, `RESUELTO` o `CERRADO` |
| `fecha_creacion` | `TIMESTAMPTZ` | NOT NULL, default `CURRENT_TIMESTAMP` |
| `fecha_resolucion` | `TIMESTAMPTZ` | Opcional; no anterior a la creación |
| `usuario_id` | `BIGINT` | NOT NULL, FK `usuarios(id)` |

### `articulos_conocimiento`

Guarda el contenido de conocimiento, su estado de publicación/verificación y el seguimiento de indexación. `contenido_hash` evita duplicar contenido idéntico.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `titulo` | `VARCHAR(200)` | NOT NULL |
| `problema`, `sintomas`, `causa`, `solucion` | `TEXT` | NOT NULL |
| `fecha_creacion` | `TIMESTAMPTZ` | NOT NULL, default `CURRENT_TIMESTAMP` |
| `fecha_actualizacion` | `TIMESTAMPTZ` | NOT NULL, no anterior a creación |
| `activo` | `BOOLEAN` | NOT NULL, default `TRUE` |
| `verificado` | `BOOLEAN` | NOT NULL, default `FALSE` |
| `contenido_hash` | `VARCHAR(64)` | NOT NULL, único |
| `indexado_en` | `TIMESTAMPTZ` | Opcional; fecha de indexación |
| `autor_id` | `BIGINT` | NOT NULL, FK `usuarios(id)` |

### `consultas_ia`

Registra la pregunta y el resultado de procesamiento para un incidente y usuario.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `incidente_id` | `BIGINT` | NOT NULL, FK `incidentes(id)` |
| `usuario_id` | `BIGINT` | NOT NULL, FK `usuarios(id)` |
| `pregunta` | `TEXT` | NOT NULL |
| `fecha` | `TIMESTAMPTZ` | NOT NULL, default `CURRENT_TIMESTAMP` |
| `estado` | `VARCHAR(20)` | `PENDIENTE`, `RESPONDIDA`, `SIN_RESULTADOS` o `ERROR` |

### `respuestas_ia`

Una consulta puede tener como máximo una respuesta, garantizado por la unicidad de `consulta_id`.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `consulta_id` | `BIGINT` | NOT NULL, FK `consultas_ia(id)`, único |
| `respuesta` | `TEXT` | NOT NULL |
| `fecha` | `TIMESTAMPTZ` | NOT NULL, default `CURRENT_TIMESTAMP` |

### `fuentes_respuesta`

Asocia los artículos usados como fuente con cada respuesta. La similitud está entre 0 y 1; un artículo no se repite como fuente dentro de una misma respuesta.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `respuesta_id` | `BIGINT` | NOT NULL, FK `respuestas_ia(id)` |
| `articulo_id` | `BIGINT` | NOT NULL, FK `articulos_conocimiento(id)` |
| `similitud` | `NUMERIC(5,4)` | NOT NULL, CHECK entre 0 y 1 |

Restricción única: `(respuesta_id, articulo_id)`.

### `calificaciones`

Registra una calificación por respuesta. Según el DDL acordado, la unicidad es por `respuesta_id`: una respuesta tiene una sola calificación en total, aunque se guarda también quién la emitió.

| Columna | Tipo | Regla |
|---|---|---|
| `id` | `BIGSERIAL` | PK |
| `respuesta_id` | `BIGINT` | NOT NULL, FK `respuestas_ia(id)`, único |
| `usuario_id` | `BIGINT` | NOT NULL, FK `usuarios(id)` |
| `puntuacion` | `SMALLINT` | NOT NULL, CHECK entre 1 y 5 |
| `comentario` | `TEXT` | Opcional |
| `fecha` | `TIMESTAMPTZ` | NOT NULL, default `CURRENT_TIMESTAMP` |

## 2. Relaciones

```text
usuarios 1 ─── N incidentes
categorias 1 ─── N incidentes
usuarios 1 ─── N articulos_conocimiento (autor)
incidentes 1 ─── N consultas_ia
usuarios 1 ─── N consultas_ia
consultas_ia 1 ─── 0..1 respuestas_ia
respuestas_ia 1 ─── N fuentes_respuesta
articulos_conocimiento 1 ─── N fuentes_respuesta
respuestas_ia 1 ─── 0..1 calificaciones
usuarios 1 ─── N calificaciones
```

Todas las claves foráneas usan `ON DELETE RESTRICT`, según el DDL entregado. Esto evita borrar entidades referenciadas y perder trazabilidad.

## 3. DDL de referencia

```sql
CREATE TABLE usuarios (
    id              BIGSERIAL PRIMARY KEY,
    nombre          VARCHAR(100) NOT NULL,
    correo          VARCHAR(150) NOT NULL,
    password_hash   VARCHAR(100) NOT NULL,
    rol             VARCHAR(20) NOT NULL DEFAULT 'USUARIO'
                    CHECK (rol IN ('ADMINISTRADOR', 'USUARIO')),
    area            VARCHAR(100) NOT NULL,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuarios_correo UNIQUE (correo),
    CONSTRAINT chk_usuarios_correo_minusculas CHECK (correo = LOWER(correo))
);

CREATE TABLE categorias (
    id          BIGSERIAL PRIMARY KEY,
    nombre      VARCHAR(80) NOT NULL,
    descripcion TEXT,
    CONSTRAINT uq_categorias_nombre UNIQUE (nombre)
);

CREATE TABLE incidentes (
    id               BIGSERIAL PRIMARY KEY,
    titulo           VARCHAR(200) NOT NULL,
    descripcion      TEXT NOT NULL,
    categoria_id     BIGINT NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    prioridad        VARCHAR(20) NOT NULL CHECK (prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')),
    estado           VARCHAR(20) NOT NULL CHECK (estado IN ('ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO')),
    fecha_creacion   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion TIMESTAMPTZ NULL,
    usuario_id       BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT chk_incidente_fechas CHECK (fecha_resolucion IS NULL OR fecha_resolucion >= fecha_creacion),
    CONSTRAINT chk_incidente_resuelto_con_fecha CHECK (estado NOT IN ('RESUELTO', 'CERRADO') OR fecha_resolucion IS NOT NULL)
);

CREATE TABLE articulos_conocimiento (
    id                  BIGSERIAL PRIMARY KEY,
    titulo              VARCHAR(200) NOT NULL,
    problema            TEXT NOT NULL,
    sintomas            TEXT NOT NULL,
    causa               TEXT NOT NULL,
    solucion            TEXT NOT NULL,
    fecha_creacion      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    activo              BOOLEAN NOT NULL DEFAULT TRUE,
    verificado          BOOLEAN NOT NULL DEFAULT FALSE,
    contenido_hash      VARCHAR(64) NOT NULL,
    indexado_en         TIMESTAMPTZ NULL,
    autor_id            BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT uq_articulos_contenido_hash UNIQUE (contenido_hash),
    CONSTRAINT chk_articulo_fechas CHECK (fecha_actualizacion >= fecha_creacion)
);

CREATE TABLE consultas_ia (
    id           BIGSERIAL PRIMARY KEY,
    incidente_id BIGINT NOT NULL REFERENCES incidentes(id) ON DELETE RESTRICT,
    usuario_id   BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    pregunta     TEXT NOT NULL,
    fecha        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado       VARCHAR(20) NOT NULL CHECK (estado IN ('PENDIENTE', 'RESPONDIDA', 'SIN_RESULTADOS', 'ERROR'))
);

CREATE TABLE respuestas_ia (
    id          BIGSERIAL PRIMARY KEY,
    consulta_id BIGINT NOT NULL REFERENCES consultas_ia(id) ON DELETE RESTRICT,
    respuesta   TEXT NOT NULL,
    fecha       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_respuestas_consulta UNIQUE (consulta_id)
);

CREATE TABLE fuentes_respuesta (
    id           BIGSERIAL PRIMARY KEY,
    respuesta_id BIGINT NOT NULL REFERENCES respuestas_ia(id) ON DELETE RESTRICT,
    articulo_id  BIGINT NOT NULL REFERENCES articulos_conocimiento(id) ON DELETE RESTRICT,
    similitud    NUMERIC(5,4) NOT NULL CHECK (similitud >= 0 AND similitud <= 1),
    CONSTRAINT uq_fuente_respuesta_articulo UNIQUE (respuesta_id, articulo_id)
);

CREATE TABLE calificaciones (
    id           BIGSERIAL PRIMARY KEY,
    respuesta_id BIGINT NOT NULL REFERENCES respuestas_ia(id) ON DELETE RESTRICT,
    usuario_id   BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    puntuacion   SMALLINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
    comentario   TEXT,
    fecha        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_calificacion_respuesta UNIQUE (respuesta_id)
);
```

## 4. Notas de implementación

- El esquema anterior define el **modelo esperado**. Antes de afirmar que está desplegado, se debe contrastar con `prisma/schema.prisma` y las migraciones vigentes.
- `usuarios.area` es texto; este modelo no incluye una tabla `areas` ni `area_id`.
- La restricción indicada para calificaciones es `UNIQUE (respuesta_id)`, no `UNIQUE (usuario_id, respuesta_id)`. Por ello solo se admite una calificación por respuesta en total.
- La fecha de creación y las fechas de auditoría usan `TIMESTAMPTZ`; la interpretación y serialización debe conservar zona horaria.
- No se especificaron índices adicionales aparte de PK, UNIQUE y los índices que PostgreSQL crea para restricciones únicas. Si las consultas lo requieren, documentar y versionar esos índices mediante migración.

## 5. Documentos relacionados

- [Diagnóstico de brechas](../02-brechas.md): fotografía del estado revisado y brechas detectadas.
- [Contrato de API](../api-contract.md): payloads y endpoints que operan sobre estas entidades.
- [Arquitectura](../arquitectura.md): decisiones de persistencia y estructura del backend.
