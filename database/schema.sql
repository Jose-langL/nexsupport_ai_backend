-- Áreas organizacionales
CREATE TABLE areas (
    id          BIGSERIAL PRIMARY KEY,
    nombre      VARCHAR(80) NOT NULL UNIQUE,
    descripcion TEXT,
    activo      BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en   TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Usuarios --
CREATE TABLE usuarios (
    id              BIGSERIAL PRIMARY KEY,
    nombre          VARCHAR(120) NOT NULL,
    correo          VARCHAR(160) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    rol             VARCHAR(30)  NOT NULL DEFAULT 'USUARIO'
                    CHECK (rol IN ('ADMINISTRADOR', 'USUARIO')),
    area_id         BIGINT NOT NULL REFERENCES areas(id) ON DELETE RESTRICT,
    activo          BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en       TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuarios_correo UNIQUE (correo),
    CONSTRAINT chk_usuarios_correo_minusculas CHECK (correo = LOWER(correo))
);

-- Categorias --
CREATE TABLE categorias (
    id          BIGSERIAL PRIMARY KEY,
    nombre      VARCHAR(80) NOT NULL,
    descripcion TEXT,
    CONSTRAINT uq_categorias_nombre UNIQUE (nombre)
);


-- Incidentes --
CREATE TABLE incidentes (
    id               BIGSERIAL PRIMARY KEY,
    titulo           VARCHAR(200) NOT NULL,
    descripcion      TEXT NOT NULL,
    categoria_id     BIGINT NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    prioridad        VARCHAR(20) NOT NULL
                     CHECK (prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')),
    estado           VARCHAR(20) NOT NULL
                     CHECK (estado IN ('ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO')),
    fecha_creacion   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion TIMESTAMPTZ NULL,
    usuario_id       BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    CONSTRAINT chk_incidente_fechas CHECK (
        fecha_resolucion IS NULL OR fecha_resolucion >= fecha_creacion
    ),
    CONSTRAINT chk_incidente_resuelto_con_fecha CHECK (
        estado NOT IN ('RESUELTO', 'CERRADO') OR fecha_resolucion IS NOT NULL
    )
);


-- Articulos --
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

-- Consultas IA --
CREATE TABLE consultas_ia (
    id           BIGSERIAL PRIMARY KEY,
    incidente_id BIGINT NOT NULL REFERENCES incidentes(id) ON DELETE RESTRICT,
    usuario_id   BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    pregunta     TEXT NOT NULL,
    fecha        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado       VARCHAR(20) NOT NULL
                 CHECK (estado IN ('PENDIENTE', 'RESPONDIDA', 'SIN_RESULTADOS', 'ERROR'))
);

-- Respuestas IA --
CREATE TABLE respuestas_ia (
    id          BIGSERIAL PRIMARY KEY,
    consulta_id BIGINT NOT NULL REFERENCES consultas_ia(id) ON DELETE RESTRICT,
    respuesta   TEXT NOT NULL,
    fecha       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_respuestas_consulta UNIQUE (consulta_id)
);

-- Fuente Respuestas --
CREATE TABLE fuentes_respuesta (
    id           BIGSERIAL PRIMARY KEY,
    respuesta_id BIGINT NOT NULL REFERENCES respuestas_ia(id) ON DELETE RESTRICT,
    articulo_id  BIGINT NOT NULL REFERENCES articulos_conocimiento(id) ON DELETE RESTRICT,
    similitud    NUMERIC(5,4) NOT NULL CHECK (similitud >= 0 AND similitud <= 1),
    CONSTRAINT uq_fuente_respuesta_articulo UNIQUE (respuesta_id, articulo_id)
);

-- Calificaciones --
CREATE TABLE calificaciones (
    id           BIGSERIAL PRIMARY KEY,
    respuesta_id BIGINT NOT NULL REFERENCES respuestas_ia(id) ON DELETE RESTRICT,
    usuario_id   BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    puntuacion   SMALLINT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
    comentario   TEXT,
    fecha        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_calificaciones_usuario_respuesta UNIQUE (usuario_id, respuesta_id)
);

---------------
-- INDICES --
---------------

-- Filtros combinados del dashboard
CREATE INDEX idx_incidentes_filtros
	ON incidentes (fecha_creacion, categoria_id, prioridad, estado);
-- Porcentaje de solucion y el tiempo promedio de respuesta
CREATE INDEX idx_incidentes_resolucion
	ON incidentes (estado, fecha_resolucion);
-- Búsqueda de incidentes por usuario
CREATE INDEX idx_incidentes_usuario
	ON incidentes (usuario_id);
-- Lectura de artículos indexables
CREATE INDEX idx_articulos_activo_verif
	ON articulos_conocimiento (activo, verificado);
-- Historial de asistencias de un incidente
CREATE INDEX idx_consultas_incidente
	ON consultas_ia (incidente_id, fecha);
CREATE INDEX idx_consultas_usuario
	ON consultas_ia (usuario_id);
--  índice (respuesta_id, articulo_id)
CREATE INDEX idx_fuentes_articulo
	ON fuentes_respuesta (articulo_id);
