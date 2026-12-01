const errorResponse = (description, code) => ({
  description,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/Error' },
      example: {
        error: {
          code: code ?? 'VALIDACION_FALLIDA',
          message: 'La peticion contiene datos invalidos.',
          details: { campos: { campo: ['Mensaje de validacion'] } },
        },
      },
    },
  },
});

const dataResponse = (description, schema) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: { data: schema },
      },
    },
  },
});

const listResponse = (description, schema) => ({
  description,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          data: { type: 'array', items: schema },
          paginacion: { $ref: '#/components/schemas/Paginacion' },
        },
      },
    },
  },
});

const body = (schema, example) => ({
  required: true,
  content: {
    'application/json': {
      schema,
      ...(example ? { example } : {}),
    },
  },
});

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
};

const filtrosAnalitica = [
  { $ref: '#/components/parameters/FechaInicio' },
  { $ref: '#/components/parameters/FechaFin' },
  { $ref: '#/components/parameters/CategoriaId' },
  { $ref: '#/components/parameters/Prioridad' },
];

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Next Support API',
    version: '1.0.0',
    description:
      'API REST de Next Support. El frontend solo consume /api/*; PostgreSQL es la fuente de verdad y la analitica se calcula con SQL real.',
  },
  servers: [{ url: '/api', description: 'API local' }],
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Autenticacion' },
    { name: 'Salud' },
    { name: 'Incidentes' },
    { name: 'Conocimiento' },
    { name: 'Asistente RAG' },
    { name: 'Historial y evaluacion' },
    { name: 'Analitica' },
    { name: 'Catalogos' },
    { name: 'Interno' },
  ],
  paths: {
    '/auth/login': {
      post: {
        tags: ['Autenticacion'],
        summary: 'Iniciar sesion y obtener JWT',
        security: [],
        requestBody: body({ $ref: '#/components/schemas/LoginRequest' }, {
          correo: 'usuario@example.com',
          password: 'contrasena-de-usuario',
        }),
        responses: {
          200: dataResponse('Sesion iniciada.', {
            type: 'object',
            properties: {
              token: { type: 'string' },
              tokenType: { type: 'string', example: 'Bearer' },
              expiraEn: { type: 'string', format: 'date-time' },
              usuario: { $ref: '#/components/schemas/Usuario' },
            },
          }),
          400: errorResponse('Correo o contrasena invalidos.'),
          401: errorResponse('Credenciales invalidas.', 'CREDENCIALES_INVALIDAS'),
          429: errorResponse('Demasiados intentos de login.', 'DEMASIADOS_INTENTOS_LOGIN'),
        },
      },
    },
    '/auth/areas': {
      get: {
        tags: ['Autenticacion'],
        summary: 'Listar areas activas disponibles para registro',
        security: [],
        responses: {
          200: dataResponse('Areas disponibles.', {
            type: 'array',
            items: { $ref: '#/components/schemas/Area' },
          }),
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Autenticacion'],
        summary: 'Crear una cuenta de usuario y obtener una sesion',
        security: [],
        requestBody: body({ $ref: '#/components/schemas/RegisterRequest' }, {
          nombre: 'Usuario Nuevo',
          correo: 'usuario@example.com',
          password: 'contrasena-segura',
          areaId: 1,
        }),
        responses: {
          201: dataResponse('Cuenta creada y sesion iniciada.', {
            type: 'object',
            properties: {
              token: { type: 'string' },
              tokenType: { type: 'string', example: 'Bearer' },
              expiraEn: { type: 'string', format: 'date-time' },
              usuario: { $ref: '#/components/schemas/Usuario' },
            },
          }),
          400: errorResponse('Datos de registro invalidos.'),
          409: errorResponse('El correo ya esta registrado.', 'REGISTRO_DUPLICADO'),
          429: errorResponse('Demasiados intentos de registro.', 'DEMASIADOS_INTENTOS_REGISTRO'),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Autenticacion'],
        summary: 'Obtener el usuario autenticado',
        responses: {
          200: dataResponse('Usuario autenticado.', {
            $ref: '#/components/schemas/Usuario',
          }),
          401: errorResponse('JWT ausente, invalido o expirado.', 'NO_AUTENTICADO'),
        },
      },
    },
    '/health': {
      get: {
        tags: ['Salud'],
        summary: 'Estado de la API y PostgreSQL',
        security: [],
        responses: {
          200: dataResponse('API y base de datos disponibles.', {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'ok' },
              database: { type: 'string', example: 'ok' },
              uptimeSegundos: { type: 'integer', example: 42 },
              timestamp: { type: 'string', format: 'date-time' },
            },
          }),
          503: errorResponse('PostgreSQL no responde.', 'DB_NO_DISPONIBLE'),
        },
      },
    },

    '/incidentes': {
      post: {
        tags: ['Incidentes'],
        summary: 'Crear un incidente (RF01)',
        requestBody: body(
          { $ref: '#/components/schemas/IncidenteCreate' },
          {
            titulo: 'Sin acceso a la red corporativa',
            descripcion: 'El usuario no puede acceder a los recursos internos desde su equipo.',
            categoriaId: 1,
            prioridad: 'ALTA',
            usuarioId: 2,
          },
        ),
        responses: {
          201: dataResponse('Incidente creado.', { $ref: '#/components/schemas/Incidente' }),
          400: errorResponse('Datos invalidos, categoria o usuario inexistente.'),
        },
      },
      get: {
        tags: ['Incidentes'],
        summary: 'Listar incidentes con filtros y paginacion (RF01)',
        parameters: [
          { $ref: '#/components/parameters/FechaInicio' },
          { $ref: '#/components/parameters/FechaFin' },
          { $ref: '#/components/parameters/CategoriaId' },
          { $ref: '#/components/parameters/Prioridad' },
          { $ref: '#/components/parameters/EstadoIncidente' },
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
        ],
        responses: {
          200: listResponse('Listado paginado.', { $ref: '#/components/schemas/Incidente' }),
          400: errorResponse('Filtros invalidos.'),
        },
      },
    },

    '/incidentes/{id}': {
      get: {
        tags: ['Incidentes'],
        summary: 'Detalle de un incidente con sus consultas IA',
        parameters: [idParam],
        responses: {
          200: dataResponse('Incidente con historial.', { $ref: '#/components/schemas/IncidenteDetalle' }),
          404: errorResponse('Incidente inexistente.', 'INCIDENTE_NO_ENCONTRADO'),
        },
      },
    },

    '/incidentes/{id}/estado': {
      patch: {
        tags: ['Incidentes'],
        summary: 'Cambiar el estado de un incidente',
        parameters: [idParam],
        requestBody: body(
          {
            type: 'object',
            required: ['estado'],
            properties: { estado: { $ref: '#/components/schemas/EstadoIncidente' } },
          },
          { estado: 'RESUELTO' },
        ),
        responses: {
          200: dataResponse('Incidente actualizado.', { $ref: '#/components/schemas/Incidente' }),
          404: errorResponse('Incidente inexistente.', 'INCIDENTE_NO_ENCONTRADO'),
        },
      },
    },

    '/incidentes/{id}/asistencias': {
      get: {
        tags: ['Historial y evaluacion'],
        summary: 'Historial de asistencias IA de un incidente (RF08)',
        parameters: [idParam],
        responses: {
          200: dataResponse('Historial cronologico.', {
            type: 'array',
            items: { $ref: '#/components/schemas/Asistencia' },
          }),
          404: errorResponse('Incidente inexistente.', 'INCIDENTE_NO_ENCONTRADO'),
        },
      },
    },

    '/articulos': {
      post: {
        tags: ['Conocimiento'],
        summary: 'Crear articulo y calcular contenidoHash (RF02)',
        requestBody: body(
          { $ref: '#/components/schemas/ArticuloCreate' },
          {
            titulo: 'VPN no establece conexion por certificado vencido',
            problema: 'El cliente VPN rechaza la conexion con error de certificado.',
            sintomas: 'Mensaje de certificado expirado y reconexion en bucle.',
            causa: 'Certificado del gateway VPN vencido.',
            solucion: 'Renovar el certificado, reiniciar el servicio y validar desde un cliente externo.',
            activo: true,
            verificado: true,
          },
        ),
        responses: {
          201: {
            description: 'Articulo creado; indica si se solicito reindexacion.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Articulo' },
                    reindexacion: {
                      type: 'string',
                      enum: ['solicitada', 'fallida', 'no_requerida'],
                    },
                  },
                },
              },
            },
          },
          400: errorResponse('Datos invalidos.'),
        },
      },
      get: {
        tags: ['Conocimiento'],
        summary: 'Listar articulos; soloElegibles filtra activo y verificado',
        parameters: [
          { name: 'soloElegibles', in: 'query', schema: { type: 'boolean' } },
          { name: 'busqueda', in: 'query', schema: { type: 'string', maxLength: 120 } },
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
        ],
        responses: {
          200: listResponse('Listado paginado.', { $ref: '#/components/schemas/Articulo' }),
        },
      },
    },

    '/articulos/reindexar': {
      post: {
        tags: ['Conocimiento'],
        summary: 'Disparar el Flujo 1 de n8n (RF03)',
        requestBody: body(
          {
            type: 'object',
            properties: {
              articuloId: { type: 'integer', minimum: 1 },
              motivo: { type: 'string', minLength: 1, maxLength: 120 },
            },
            additionalProperties: false,
          },
          { articuloId: 15, motivo: 'manual' },
        ),
        responses: {
          200: dataResponse('Reindexacion completada.', {
            type: 'object',
            properties: {
              estado: { type: 'string', example: 'COMPLETADA' },
              resultado: { type: 'object', additionalProperties: true },
            },
          }),
          502: errorResponse('No se pudo disparar el Flujo 1.', 'REINDEXACION_FALLIDA'),
        },
      },
    },

    '/articulos/{id}': {
      get: {
        tags: ['Conocimiento'],
        summary: 'Detalle de articulo',
        parameters: [idParam],
        responses: {
          200: dataResponse('Articulo completo.', { $ref: '#/components/schemas/Articulo' }),
          404: errorResponse('Articulo inexistente.', 'ARTICULO_NO_ENCONTRADO'),
        },
      },
      put: {
        tags: ['Conocimiento'],
        summary: 'Actualizar articulo y recalcular contenidoHash',
        parameters: [idParam],
        requestBody: body({ $ref: '#/components/schemas/ArticuloUpdate' }),
        responses: {
          200: dataResponse('Articulo actualizado.', { $ref: '#/components/schemas/Articulo' }),
          404: errorResponse('Articulo inexistente.', 'ARTICULO_NO_ENCONTRADO'),
        },
      },
    },

    '/articulos/{id}/estado': {
      patch: {
        tags: ['Conocimiento'],
        summary: 'Activar, verificar o desactivar un articulo (RF02, prueba #6)',
        parameters: [idParam],
        requestBody: body({
          type: 'object',
          properties: {
            activo: { type: 'boolean' },
            verificado: { type: 'boolean' },
          },
          additionalProperties: false,
        }, { activo: false }),
        responses: {
          200: dataResponse('Estado actualizado.', { $ref: '#/components/schemas/Articulo' }),
          404: errorResponse('Articulo inexistente.', 'ARTICULO_NO_ENCONTRADO'),
        },
      },
    },

    '/asistente/consultar': {
      post: {
        tags: ['Asistente RAG'],
        summary: 'Consultar el asistente con fuentes revalidadas en PostgreSQL (RF04/RF05)',
        requestBody: body({
          type: 'object',
          required: ['incidenteId', 'descripcion'],
          properties: {
            incidenteId: { type: 'integer', minimum: 1 },
            descripcion: { type: 'string', maxLength: 2000 },
            usuarioId: { type: 'integer', minimum: 1, description: 'Opcional; por defecto el usuario del incidente.' },
          },
          additionalProperties: false,
        }, {
          incidenteId: 3,
          descripcion: 'La VPN conecta pero no resuelve nombres internos.',
        }),
        responses: {
          200: dataResponse('Respuesta, ausencia de resultados o estado controlado.', {
            type: 'object',
            properties: {
              consultaId: { type: 'integer' },
              respuestaId: { type: 'integer', nullable: true },
              estado: { type: 'string', enum: ['RESPONDIDA', 'SIN_RESULTADOS'] },
              solucionSugerida: { type: 'string', nullable: true },
              pasos: { type: 'array', items: { type: 'string' } },
              fuentes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    articuloId: { type: 'integer' },
                    titulo: { type: 'string' },
                    similitud: { type: 'number' },
                  },
                },
              },
            },
          }),
          400: errorResponse('Descripcion vacia o datos invalidos.', 'DESCRIPCION_VACIA'),
          404: errorResponse('Incidente inexistente.', 'INCIDENTE_NO_ENCONTRADO'),
          502: errorResponse('n8n/Gemini no disponible o respuesta invalida.', 'ASISTENTE_NO_DISPONIBLE'),
          504: errorResponse('n8n supero el timeout.', 'N8N_TIMEOUT'),
        },
      },
    },

    '/respuestas/{id}/calificaciones': {
      post: {
        tags: ['Historial y evaluacion'],
        summary: 'Calificar una respuesta de 1 a 5 (RF08, prueba #10)',
        parameters: [idParam],
        requestBody: body({
          type: 'object',
          required: ['puntuacion'],
          properties: {
            puntuacion: { type: 'integer', minimum: 1, maximum: 5 },
            comentario: { type: 'string', maxLength: 500, nullable: true },
            usuarioId: { type: 'integer', minimum: 1, description: 'Opcional; por defecto el usuario de la consulta.' },
          },
          additionalProperties: false,
        }, { puntuacion: 5, comentario: 'Resolvio el problema en el primer intento.' }),
        responses: {
          201: dataResponse('Calificacion persistida.', { $ref: '#/components/schemas/Calificacion' }),
          400: errorResponse('Puntuacion fuera de 1-5.', 'VALIDACION_FALLIDA'),
          404: errorResponse('Respuesta inexistente.', 'RESPUESTA_NO_ENCONTRADA'),
        },
      },
    },

    '/analitica/resumen': {
      get: {
        tags: ['Analitica'],
        summary: 'KPI-01/02/03: totales, porcentaje de resolucion y promedio de horas',
        parameters: filtrosAnalitica,
        responses: { 200: dataResponse('Resumen de incidentes.', { $ref: '#/components/schemas/Resumen' }) },
      },
    },
    '/analitica/tendencia-semanal': {
      get: {
        tags: ['Analitica'],
        summary: 'KPI-04: incidentes por semana',
        parameters: filtrosAnalitica,
        responses: { 200: dataResponse('Serie semanal.', { type: 'array', items: { $ref: '#/components/schemas/SerieSemanal' } }) },
      },
    },
    '/analitica/por-categoria': {
      get: {
        tags: ['Analitica'],
        summary: 'KPI-05: distribucion por categoria',
        parameters: filtrosAnalitica,
        responses: { 200: dataResponse('Ranking de categorias.', { type: 'array', items: { $ref: '#/components/schemas/CategoriaKpi' } }) },
      },
    },
    '/analitica/rag': {
      get: {
        tags: ['Analitica'],
        summary: 'KPI-06: efectividad del asistente por estado',
        parameters: filtrosAnalitica,
        responses: { 200: dataResponse('Distribucion de consultas IA.', { type: 'array', items: { $ref: '#/components/schemas/RagKpi' } }) },
      },
    },
    '/analitica/calificaciones': {
      get: {
        tags: ['Analitica'],
        summary: 'KPI-07: promedio e histograma de calificaciones',
        parameters: filtrosAnalitica,
        responses: { 200: dataResponse('Calificaciones.', { $ref: '#/components/schemas/CalificacionesKpi' }) },
      },
    },
    '/analitica/dashboard': {
      get: {
        tags: ['Analitica'],
        summary: 'Todos los KPI en una sola respuesta (RF07)',
        parameters: filtrosAnalitica,
        responses: {
          200: dataResponse('Dashboard completo.', {
            type: 'object',
            properties: {
              resumen: { $ref: '#/components/schemas/Resumen' },
              porCategoria: { type: 'array', items: { $ref: '#/components/schemas/CategoriaKpi' } },
              tendenciaSemanal: { type: 'array', items: { $ref: '#/components/schemas/SerieSemanal' } },
              efectividadRag: { type: 'array', items: { $ref: '#/components/schemas/RagKpi' } },
              calificaciones: { $ref: '#/components/schemas/CalificacionesKpi' },
            },
          }),
        },
      },
    },

    '/categorias': {
      get: {
        tags: ['Catalogos'],
        summary: 'Listar categorias',
        parameters: [
          { name: 'busqueda', in: 'query', schema: { type: 'string' } },
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
        ],
        responses: { 200: listResponse('Categorias.', { $ref: '#/components/schemas/Categoria' }) },
      },
      post: {
        tags: ['Catalogos'],
        summary: 'Crear categoria',
        requestBody: body({
          type: 'object',
          required: ['nombre'],
          properties: {
            nombre: { type: 'string', maxLength: 80 },
            descripcion: { type: 'string', nullable: true },
          },
        }),
        responses: { 201: dataResponse('Categoria creada.', { $ref: '#/components/schemas/Categoria' }) },
      },
    },

    '/categorias/{id}': {
      get: {
        tags: ['Catalogos'],
        summary: 'Detalle de categoria',
        parameters: [idParam],
        responses: {
          200: dataResponse('Categoria.', { $ref: '#/components/schemas/Categoria' }),
          404: errorResponse('Categoria inexistente.', 'REGISTRO_NO_ENCONTRADO'),
        },
      },
    },

    '/usuarios': {
      get: {
        tags: ['Catalogos'],
        summary: 'Listar usuarios (solo datos publicos)',
        parameters: [
          { name: 'activo', in: 'query', schema: { type: 'boolean' } },
          { name: 'areaId', in: 'query', schema: { type: 'integer' } },
          { name: 'rol', in: 'query', schema: { type: 'string', enum: ['ADMINISTRADOR', 'USUARIO'] } },
          { name: 'busqueda', in: 'query', schema: { type: 'string' } },
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
        ],
        responses: { 200: listResponse('Usuarios.', { $ref: '#/components/schemas/Usuario' }) },
      },
      post: {
        tags: ['Catalogos'],
        summary: 'Crear usuario',
        requestBody: body({
          type: 'object',
          required: ['nombre', 'correo', 'password', 'areaId'],
          properties: {
            nombre: { type: 'string', maxLength: 120 },
            correo: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 8 },
            rol: { type: 'string', enum: ['ADMINISTRADOR', 'USUARIO'] },
            areaId: { type: 'integer' },
            activo: { type: 'boolean' },
          },
        }),
        responses: {
          201: dataResponse('Usuario creado (sin password_hash).', { $ref: '#/components/schemas/Usuario' }),
          400: errorResponse('Area inexistente o datos invalidos.', 'AREA_INEXISTENTE'),
        },
      },
    },

    '/usuarios/{id}': {
      get: {
        tags: ['Catalogos'],
        summary: 'Detalle de usuario',
        parameters: [idParam],
        responses: {
          200: dataResponse('Usuario.', { $ref: '#/components/schemas/Usuario' }),
          404: errorResponse('Usuario inexistente.', 'REGISTRO_NO_ENCONTRADO'),
        },
      },
    },

    '/areas': {
      get: {
        tags: ['Catalogos'],
        summary: 'Listar areas organizacionales',
        parameters: [
          { name: 'activo', in: 'query', schema: { type: 'boolean' } },
          { name: 'busqueda', in: 'query', schema: { type: 'string' } },
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
        ],
        responses: { 200: listResponse('Areas.', { $ref: '#/components/schemas/Area' }) },
      },
      post: {
        tags: ['Catalogos'],
        summary: 'Crear area',
        requestBody: body({
          type: 'object',
          required: ['nombre'],
          properties: {
            nombre: { type: 'string', maxLength: 80 },
            descripcion: { type: 'string', nullable: true },
            activo: { type: 'boolean' },
          },
        }),
        responses: { 201: dataResponse('Area creada.', { $ref: '#/components/schemas/Area' }) },
      },
    },

    '/internal/articulos-elegibles': {
      get: {
        tags: ['Interno'],
        summary: 'Articulos activos y verificados para el Flujo 1 de n8n',
        description: 'Protegido con la cabecera x-internal-token (o Authorization: Bearer).',
        security: [{ internalToken: [] }],
        responses: {
          200: dataResponse('Articulos elegibles con su contenidoHash.', {
            type: 'array',
            items: { $ref: '#/components/schemas/ArticuloElegible' },
          }),
          401: errorResponse('Token interno invalido.', 'TOKEN_INTERNO_INVALIDO'),
        },
      },
    },
  },

  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      internalToken: { type: 'apiKey', in: 'header', name: 'x-internal-token' },
    },
    parameters: {
      Page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
      Limit: {
        name: 'limit',
        in: 'query',
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
      FechaInicio: {
        name: 'fechaInicio',
        in: 'query',
        schema: { type: 'string', format: 'date' },
        description: 'Inclusivo desde 00:00:00.000 UTC.',
      },
      FechaFin: {
        name: 'fechaFin',
        in: 'query',
        schema: { type: 'string', format: 'date' },
        description: 'Inclusivo hasta 23:59:59.999 UTC.',
      },
      CategoriaId: { name: 'categoriaId', in: 'query', schema: { type: 'integer', minimum: 1 } },
      Prioridad: {
        name: 'prioridad',
        in: 'query',
        schema: { $ref: '#/components/schemas/Prioridad' },
      },
      EstadoIncidente: {
        name: 'estado',
        in: 'query',
        schema: { $ref: '#/components/schemas/EstadoIncidente' },
      },
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['correo', 'password'],
        properties: {
          correo: { type: 'string', format: 'email', maxLength: 160 },
          password: {
            type: 'string',
            minLength: 1,
            maxLength: 72,
            description: 'Maximo 72 bytes UTF-8 por el limite de bcrypt.',
          },
        },
        additionalProperties: false,
      },
      RegisterRequest: {
        type: 'object',
        required: ['nombre', 'correo', 'password', 'areaId'],
        properties: {
          nombre: { type: 'string', minLength: 2, maxLength: 120 },
          correo: { type: 'string', format: 'email', maxLength: 160 },
          password: { type: 'string', minLength: 8, maxLength: 72 },
          areaId: { type: 'integer', minimum: 1 },
        },
        additionalProperties: false,
      },
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'object', additionalProperties: true },
            },
            required: ['code', 'message'],
          },
        },
      },
      Paginacion: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          totalPaginas: { type: 'integer' },
        },
      },
      Prioridad: { type: 'string', enum: ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'] },
      EstadoIncidente: {
        type: 'string',
        enum: ['ABIERTO', 'EN_PROGRESO', 'RESUELTO', 'CERRADO'],
      },
      EstadoConsulta: {
        type: 'string',
        enum: ['PENDIENTE', 'RESPONDIDA', 'SIN_RESULTADOS', 'ERROR'],
      },
      Categoria: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nombre: { type: 'string' },
          descripcion: { type: 'string', nullable: true },
        },
      },
      Area: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nombre: { type: 'string' },
          descripcion: { type: 'string', nullable: true },
          activo: { type: 'boolean' },
        },
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nombre: { type: 'string' },
          correo: { type: 'string' },
          rol: { type: 'string', enum: ['ADMINISTRADOR', 'USUARIO'] },
          areaId: { type: 'integer' },
          area: { $ref: '#/components/schemas/Area' },
          activo: { type: 'boolean' },
          creadoEn: { type: 'string', format: 'date-time' },
        },
      },
      IncidenteCreate: {
        type: 'object',
        required: ['titulo', 'descripcion', 'categoriaId', 'prioridad', 'usuarioId'],
        properties: {
          titulo: { type: 'string', minLength: 5, maxLength: 200 },
          descripcion: { type: 'string', minLength: 10, maxLength: 5000 },
          categoriaId: { type: 'integer', minimum: 1 },
          prioridad: { $ref: '#/components/schemas/Prioridad' },
          usuarioId: { type: 'integer', minimum: 1 },
        },
        additionalProperties: false,
      },
      Incidente: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          titulo: { type: 'string' },
          descripcion: { type: 'string' },
          categoriaId: { type: 'integer' },
          categoria: { $ref: '#/components/schemas/Categoria' },
          prioridad: { $ref: '#/components/schemas/Prioridad' },
          estado: { $ref: '#/components/schemas/EstadoIncidente' },
          fechaCreacion: { type: 'string', format: 'date-time' },
          fechaResolucion: { type: 'string', format: 'date-time', nullable: true },
          usuarioId: { type: 'integer' },
          usuario: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              nombre: { type: 'string' },
              area: { type: 'string', nullable: true },
            },
          },
        },
      },
      IncidenteDetalle: {
        allOf: [
          { $ref: '#/components/schemas/Incidente' },
          {
            type: 'object',
            properties: {
              consultas: { type: 'array', items: { $ref: '#/components/schemas/Asistencia' } },
            },
          },
        ],
      },
      Asistencia: {
        type: 'object',
        properties: {
          consultaId: { type: 'integer' },
          pregunta: { type: 'string' },
          fecha: { type: 'string', format: 'date-time' },
          estado: { $ref: '#/components/schemas/EstadoConsulta' },
          respuesta: {
            type: 'object',
            nullable: true,
            properties: {
              respuestaId: { type: 'integer' },
              texto: { type: 'string' },
              fecha: { type: 'string', format: 'date-time' },
              fuentes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    articuloId: { type: 'integer' },
                    titulo: { type: 'string' },
                    similitud: { type: 'number' },
                  },
                },
              },
              calificaciones: {
                type: 'array',
                items: { $ref: '#/components/schemas/Calificacion' },
              },
            },
          },
        },
      },
      ArticuloCreate: {
        type: 'object',
        required: ['titulo', 'problema', 'sintomas', 'causa', 'solucion'],
        properties: {
          titulo: { type: 'string', minLength: 5, maxLength: 200 },
          problema: { type: 'string', minLength: 10, maxLength: 5000 },
          sintomas: { type: 'string', minLength: 10, maxLength: 5000 },
          causa: { type: 'string', minLength: 10, maxLength: 5000 },
          solucion: { type: 'string', minLength: 10, maxLength: 5000 },
          activo: { type: 'boolean', default: true },
          verificado: { type: 'boolean', default: false },
          autorId: { type: 'integer', minimum: 1 },
        },
        additionalProperties: false,
      },
      ArticuloUpdate: {
        type: 'object',
        properties: {
          titulo: { type: 'string', minLength: 5, maxLength: 200 },
          problema: { type: 'string', minLength: 10, maxLength: 5000 },
          sintomas: { type: 'string', minLength: 10, maxLength: 5000 },
          causa: { type: 'string', minLength: 10, maxLength: 5000 },
          solucion: { type: 'string', minLength: 10, maxLength: 5000 },
          activo: { type: 'boolean' },
          verificado: { type: 'boolean' },
          autorId: { type: 'integer', minimum: 1 },
        },
        additionalProperties: false,
      },
      Articulo: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          titulo: { type: 'string' },
          problema: { type: 'string' },
          sintomas: { type: 'string' },
          causa: { type: 'string' },
          solucion: { type: 'string' },
          fechaCreacion: { type: 'string', format: 'date-time' },
          fechaActualizacion: { type: 'string', format: 'date-time' },
          activo: { type: 'boolean' },
          verificado: { type: 'boolean' },
          elegibleRag: { type: 'boolean' },
          contenidoHash: { type: 'string' },
          indexadoEn: { type: 'string', format: 'date-time', nullable: true },
          autorId: { type: 'integer' },
          autor: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              nombre: { type: 'string' },
            },
          },
        },
      },
      ArticuloElegible: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          titulo: { type: 'string' },
          problema: { type: 'string' },
          sintomas: { type: 'string' },
          causa: { type: 'string' },
          solucion: { type: 'string' },
          contenidoHash: { type: 'string' },
          fechaActualizacion: { type: 'string', format: 'date-time' },
          indexadoEn: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      Calificacion: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          respuestaId: { type: 'integer' },
          usuarioId: { type: 'integer' },
          puntuacion: { type: 'integer', minimum: 1, maximum: 5 },
          comentario: { type: 'string', nullable: true },
          fecha: { type: 'string', format: 'date-time' },
        },
      },
      Resumen: {
        type: 'object',
        properties: {
          total: { type: 'integer' },
          abiertos: { type: 'integer' },
          enProgreso: { type: 'integer' },
          resueltos: { type: 'integer' },
          cerrados: { type: 'integer' },
          porcentajeResolucion: { type: 'number' },
          promedioHoras: { type: 'number' },
          porEstado: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                estado: { $ref: '#/components/schemas/EstadoIncidente' },
                total: { type: 'integer' },
              },
            },
          },
          porPrioridad: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                prioridad: { $ref: '#/components/schemas/Prioridad' },
                total: { type: 'integer' },
              },
            },
          },
        },
      },
      SerieSemanal: {
        type: 'object',
        properties: {
          semana: { type: 'string', format: 'date' },
          total: { type: 'integer' },
        },
      },
      CategoriaKpi: {
        type: 'object',
        properties: {
          categoriaId: { type: 'integer' },
          categoria: { type: 'string' },
          total: { type: 'integer' },
          porcentaje: { type: 'number' },
        },
      },
      RagKpi: {
        type: 'object',
        properties: {
          estado: { $ref: '#/components/schemas/EstadoConsulta' },
          total: { type: 'integer' },
          porcentaje: { type: 'number' },
        },
      },
      CalificacionesKpi: {
        type: 'object',
        properties: {
          total: { type: 'integer' },
          promedio: { type: 'number' },
          histograma: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                puntuacion: { type: 'integer' },
                total: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
};
