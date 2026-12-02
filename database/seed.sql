TRUNCATE calificaciones, fuentes_respuesta, respuestas_ia, consultas_ia,
         articulos_conocimiento, incidentes, categorias, usuarios, areas
RESTART IDENTITY CASCADE;

-- CATEGORIAS
INSERT INTO categorias (id, nombre, descripcion) VALUES
    (1, 'Conectividad', 'Redes, Wi-Fi, VPN, DNS e internet'),
    (2, 'Software',     'Sistema operativo, antivirus, licencias y ofimática'),
    (3, 'Hardware',     'Equipos de cómputo, periféricos e impresoras'),
    (4, 'Aplicaciones', 'Sistemas internos y aplicaciones de negocio'),
    (5, 'Servicios',    'Cuentas, correo, accesos y servicios de soporte');

-- AREAS
INSERT INTO areas (id, nombre) VALUES
    (1, 'TI'), (2, 'Finanzas'), (3, 'Ventas'), (4, 'Recursos Humanos'),
    (5, 'Operaciones'), (6, 'Contabilidad');

-- USUARIOS
INSERT INTO usuarios (id, nombre, correo, password_hash, rol, area_id, activo, creado_en) VALUES
    (1, 'Ana Morales',     'ana.morales@example.com',     '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'ADMINISTRADOR', 1, TRUE, '2026-08-01T00:00:00Z'),
    (2, 'Luis Pérez',      'luis.perez@example.com',      '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'ADMINISTRADOR', 1, TRUE, '2026-08-01T00:00:00Z'),
    (3, 'María Gómez',     'maria.gomez@example.com',     '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'USUARIO', 2, TRUE, '2026-08-01T00:00:00Z'),
    (4, 'Carlos Ruiz',     'carlos.ruiz@example.com',     '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'USUARIO', 3, TRUE, '2026-08-01T00:00:00Z'),
    (5, 'Sofía Castillo',  'sofia.castillo@example.com',  '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'USUARIO', 4, TRUE, '2026-08-01T00:00:00Z'),
    (6, 'Jorge Méndez',    'jorge.mendez@example.com',    '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'USUARIO', 5, TRUE, '2026-08-01T00:00:00Z'),
    (7, 'Lucía Herrera',   'lucia.herrera@example.com',   '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'USUARIO', 6, TRUE, '2026-08-01T00:00:00Z'),
    (8, 'Diego Ortiz',     'diego.ortiz@example.com',     '$2b$10$XFXtcp4KY5/UNnpAMLkEtOf6yoY21P3hvvj.Pe1naXllB.JUf7T1a', 'USUARIO', 3, TRUE, '2026-08-01T00:00:00Z');

-- INCIDENTES
INSERT INTO incidentes (id, titulo, descripcion, categoria_id, prioridad, estado, fecha_creacion, fecha_resolucion, usuario_id) VALUES
    ( 1, 'Sin internet en oficina 3',                 'Equipos sin conexión desde las 8:00',                   1, 'ALTA',    'CERRADO',     '2026-09-07T08:15Z', '2026-09-07T11:40Z', 2),
    ( 2, 'Wi-Fi lento en sala de juntas',             'Videollamadas se cortan en la sala de juntas',          1, 'MEDIA',   'RESUELTO',    '2026-09-08T09:00Z', '2026-09-08T15:30Z', 4),
    ( 3, 'VPN no conecta desde casa',                 'Error de autenticación al abrir la VPN',                1, 'ALTA',    'RESUELTO',    '2026-09-09T10:20Z', '2026-09-10T09:00Z', 3),
    ( 4, 'Excel se cierra al abrir archivo grande',   'Archivo de 80 MB provoca cierre inesperado',            2, 'MEDIA',   'CERRADO',     '2026-09-09T13:00Z', '2026-09-09T17:20Z', 3),
    ( 5, 'Impresora de contabilidad no imprime',      'Cola de impresión bloqueada',                           3, 'BAJA',    'RESUELTO',    '2026-09-10T08:30Z', '2026-09-11T12:00Z', 7),
    ( 6, 'Pantalla de laptop parpadea',               'Parpadeo intermitente al mover la tapa',                3, 'MEDIA',   'EN_PROGRESO', '2026-09-11T14:10Z', NULL,               5),
    ( 7, 'Correo no sincroniza en celular',           'La bandeja del móvil no se actualiza',                  5, 'ALTA',    'RESUELTO',    '2026-09-14T08:05Z', '2026-09-14T10:30Z', 4),
    ( 8, 'Error al iniciar sistema de facturación',   'Mensaje de error al abrir el módulo principal',         4, 'CRITICA', 'RESUELTO',    '2026-09-14T09:40Z', '2026-09-14T13:10Z', 2),
    ( 9, 'Contraseña bloqueada en intranet',          'Tres intentos fallidos bloquearon la cuenta',           5, 'MEDIA',   'CERRADO',     '2026-09-15T07:50Z', '2026-09-15T08:20Z', 6),
    (10, 'Lentitud general en servidor de archivos',  'Copias de archivos tardan más de 10 minutos',           5, 'ALTA',    'EN_PROGRESO', '2026-09-16T11:00Z', NULL,               1),
    (11, 'Teclado no responde en PC de recepción',    'Algunas teclas no registran pulsación',                 3, 'BAJA',    'ABIERTO',     '2026-09-17T08:45Z', NULL,               8),
    (12, 'DNS no resuelve dominio interno',           'Sitios internos no abren desde ninguna estación',       1, 'CRITICA', 'CERRADO',     '2026-09-17T09:10Z', '2026-09-17T10:05Z', 1),
    (13, 'Office no activa licencia',                 'Mensaje de licencia no válida tras actualización',      2, 'MEDIA',   'RESUELTO',    '2026-09-18T10:00Z', '2026-09-18T16:45Z', 3),
    (14, 'Sistema de nómina muestra error 500',       'Error al generar el reporte de nómina quincenal',       4, 'CRITICA', 'RESUELTO',    '2026-09-21T08:00Z', '2026-09-21T14:00Z', 5),
    (15, 'Cable de red dañado en bodega',             'Puerto sin enlace en la bodega',                        3, 'BAJA',    'CERRADO',     '2026-09-21T13:30Z', '2026-09-23T09:00Z', 6),
    (16, 'Antivirus genera alerta falsa',             'Bloquea un ejecutable interno legítimo',                2, 'ALTA',    'RESUELTO',    '2026-09-22T09:15Z', '2026-09-22T12:00Z', 1),
    (17, 'Monitor sin señal HDMI',                    'Pantalla en negro al conectar la laptop',               3, 'MEDIA',   'RESUELTO',    '2026-09-23T11:20Z', '2026-09-24T10:10Z', 4),
    (18, 'No abre enlace del portal de proveedores',  'El navegador muestra página en blanco',                 4, 'BAJA',    'ABIERTO',     '2026-09-24T15:00Z', NULL,               7),
    (19, 'Acceso remoto de escritorio falla',         'Conexión rechazada desde equipos externos',             1, 'ALTA',    'EN_PROGRESO', '2026-09-25T08:30Z', NULL,               2),
    (20, 'Solicitud de cuenta para nuevo empleado',   'Alta de usuario y accesos básicos',                     5, 'MEDIA',   'CERRADO',     '2026-09-28T09:00Z', '2026-09-29T11:30Z', 5),
    (21, 'Aplicación de ventas se cierra al guardar', 'Cierre inesperado al guardar una cotización',           4, 'ALTA',    'RESUELTO',    '2026-09-28T10:45Z', '2026-09-28T17:00Z', 4),
    (22, 'Impresora de red sin tóner',                'Mensaje de tóner agotado en la impresora 2',            3, 'BAJA',    'RESUELTO',    '2026-09-29T08:10Z', '2026-09-29T09:30Z', 8),
    (23, 'Wi-Fi no conecta tablets',                  'Tablets del área de ventas no se asocian a la red',     1, 'MEDIA',   'RESUELTO',    '2026-09-30T13:00Z', '2026-10-01T10:00Z', 3),
    (24, 'Error de sincronización en CRM',            'Contactos nuevos no aparecen en el CRM',                4, 'ALTA',    'CERRADO',     '2026-10-01T09:20Z', '2026-10-01T15:40Z', 4),
    (25, 'Laptop no enciende',                        'No da señal tras una caída',                            3, 'ALTA',    'EN_PROGRESO', '2026-10-02T08:00Z', NULL,               6),
    (26, 'Correo llega con retraso',                  'Mensajes tardan más de 30 minutos',                     5, 'MEDIA',   'RESUELTO',    '2026-10-05T08:40Z', '2026-10-05T12:20Z', 7),
    (27, 'Acceso a carpeta compartida denegado',      'Permiso insuficiente para editar',                      5, 'MEDIA',   'CERRADO',     '2026-10-05T10:10Z', '2026-10-06T09:00Z', 2),
    (28, 'Aplicación de inventario falla al exportar','Error de Java al generar el archivo CSV',              2, 'ALTA',    'RESUELTO',    '2026-10-06T11:00Z', '2026-10-07T16:00Z', 1),
    (29, 'Corte de internet en sucursal norte',       'Sin servicio en toda la sucursal',                      1, 'CRITICA', 'CERRADO',     '2026-10-07T07:30Z', '2026-10-07T13:45Z', 8),
    (30, 'Actualización de Windows bloqueada',        'La actualización se queda en 40%',                      2, 'BAJA',    'ABIERTO',     '2026-10-08T14:00Z', NULL,               4),
    (31, 'Escáner no digitaliza a PDF',               'Solo guarda imágenes en formato JPG',                   3, 'MEDIA',   'RESUELTO',    '2026-10-08T09:30Z', '2026-10-08T11:00Z', 5),
    (32, 'Error en módulo de reportes',               'Reporte mensual muestra totales en cero',               4, 'ALTA',    'RESUELTO',    '2026-10-12T08:20Z', '2026-10-12T12:50Z', 3),
    (33, 'Teams no permite compartir pantalla',       'Opción deshabilitada en reuniones',                     4, 'MEDIA',   'RESUELTO',    '2026-10-12T10:40Z', '2026-10-13T09:15Z', 6),
    (34, 'Router de piso 2 se reinicia solo',         'Reinicios cada dos horas',                              1, 'ALTA',    'EN_PROGRESO', '2026-10-13T08:50Z', NULL,               2),
    (35, 'Solicitud de licencia de diseño',           'Licencia para el equipo de marketing',                  2, 'BAJA',    'ABIERTO',     '2026-10-13T11:30Z', NULL,               7),
    (36, 'Cuenta bloqueada tras cambio de contraseña','Usuario no puede ingresar después del cambio',          5, 'CRITICA', 'RESUELTO',    '2026-10-12T16:00Z', '2026-10-12T16:40Z', 1);

INSERT INTO articulos_conocimiento
    (id, titulo, problema, sintomas, causa, solucion, fecha_creacion, fecha_actualizacion,
     activo, verificado, contenido_hash, indexado_en, autor_id) VALUES
    ( 1, 'Sin internet tras reinicio del switch', 'Equipos sin conexión a la red local', 'Sin acceso a internet ni a recursos internos', 'Switch con VLAN mal configurada tras corte de energía', 'Revisar configuración de VLAN, reiniciar el switch y validar enlace de uplink', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-01'::bytea),'hex'), NULL, 2),
    ( 2, 'Wi-Fi lento en salas de juntas', 'Videollamadas con cortes frecuentes', 'Latencia alta y pérdida de paquetes', 'Punto de acceso saturado por demasiados dispositivos', 'Cambiar de canal en la banda de 5 GHz y limitar dispositivos por punto', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-02'::bytea),'hex'), NULL, 2),
    ( 3, 'Error de autenticación en VPN', 'La VPN rechaza credenciales válidas', 'Mensaje de autenticación fallida', 'Contraseña expirada o certificado vencido', 'Cambiar la contraseña en el portal y renovar el certificado del cliente VPN', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-03'::bytea),'hex'), NULL, 1),
    ( 4, 'Excel se cierra con archivos grandes', 'Cierre inesperado al abrir hojas pesadas', 'Excel deja de responder y se cierra', 'Complementos incompatibles o memoria insuficiente', 'Abrir en modo seguro, deshabilitar complementos y aumentar memoria virtual', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-04'::bytea),'hex'), NULL, 1),
    ( 5, 'Cola de impresión bloqueada', 'Trabajos de impresión no salen', 'Documentos en estado pendiente indefinido', 'Trabajo corrupto en la cola del servicio de impresión', 'Detener el servicio de cola, limpiar la carpeta de spooler y reiniciar', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-05'::bytea),'hex'), NULL, 1),
    ( 6, 'Correo no sincroniza en móvil', 'La bandeja del celular no se actualiza', 'Mensajes nuevos no aparecen', 'Credenciales caducadas en la cuenta del móvil', 'Eliminar la cuenta del dispositivo y volver a agregarla con la contraseña vigente', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-06'::bytea),'hex'), NULL, 2),
    ( 7, 'Error de sincronización en CRM', 'Contactos nuevos no aparecen en el CRM', 'Registros duplicados o ausentes', 'Conector de sincronización detenido', 'Reiniciar el conector y ejecutar la sincronización manual desde el panel', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-07'::bytea),'hex'), NULL, 2),
    ( 8, 'Impresora sin señal o sin tóner', 'La impresora aparece sin conexión', 'Mensaje de tóner agotado o error de red', 'Cartucho vacío o IP cambiada', 'Verificar nivel de tóner y reasignar la IP fija en el servidor de impresión', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-08'::bytea),'hex'), NULL, 1),
    ( 9, 'Aplicación se cierra al guardar', 'Cierre inesperado al guardar un registro', 'La aplicación se cierra sin mensaje', 'Caché corrupta del cliente', 'Limpiar la caché local y reinstalar el cliente desde el repositorio', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-09'::bytea),'hex'), NULL, 2),
    (10, 'Error de Java al exportar CSV', 'La exportación falla con excepción de Java', 'Archivo no generado y error en el registro', 'Versión de Java desactualizada', 'Actualizar el runtime de Java a la versión requerida por la aplicación', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-10'::bytea),'hex'), NULL, 1),
    (11, 'Wi-Fi no conecta tablets', 'Dispositivos móviles no se asocian a la red', 'Error de contraseña o de canal no soportado', 'Configuración de seguridad incompatible', 'Cambiar el cifrado del SSID a WPA2 y revisar el canal de operación', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-11'::bytea),'hex'), NULL, 2),
    (12, 'DNS no resuelve dominios internos', 'Sitios internos no abren', 'Error de nombre no encontrado', 'Servidor DNS interno sin respuesta', 'Verificar el servicio DNS, reiniciarlo y limpiar la caché en las estaciones', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, TRUE, encode(sha256('articulo-12'::bytea),'hex'), NULL, 1),
    (13, 'Procedimiento antiguo de impresión (obsoleto)', 'Impresión en colas antiguas', 'Instrucciones no vigentes', 'Procedimiento reemplazado por una nueva versión', 'Ver el artículo vigente de cola de impresión', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', FALSE, TRUE, encode(sha256('articulo-13'::bytea),'hex'), NULL, 1),
    (14, 'Borrador de solución de correo sin revisar', 'Correo sin sincronizar en algunos equipos', 'Síntomas variados', 'Causa no confirmada', 'Pendiente de validación por el equipo técnico', '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', TRUE, FALSE, encode(sha256('articulo-14'::bytea),'hex'), NULL, 2);


-- Keep seed article hashes aligned with src/utils/hash.js.
UPDATE articulos_conocimiento
SET contenido_hash = encode(
  sha256(convert_to(concat_ws('|',
    btrim(titulo), btrim(problema), btrim(sintomas), btrim(causa), btrim(solucion)
  ), 'UTF8')),
  'hex'
);

SELECT setval(pg_get_serial_sequence('categorias', 'id'),          (SELECT MAX(id) FROM categorias));
SELECT setval(pg_get_serial_sequence('areas', 'id'),               (SELECT MAX(id) FROM areas));
SELECT setval(pg_get_serial_sequence('usuarios', 'id'),            (SELECT MAX(id) FROM usuarios));
SELECT setval(pg_get_serial_sequence('incidentes', 'id'),          (SELECT MAX(id) FROM incidentes));
SELECT setval(pg_get_serial_sequence('articulos_conocimiento', 'id'), (SELECT MAX(id) FROM articulos_conocimiento));
