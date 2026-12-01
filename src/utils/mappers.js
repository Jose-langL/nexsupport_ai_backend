import { toIso, toNumber } from './format.js';

export function mapIncidente(row) {
  if (!row) return null;
  return {
    id: toNumber(row.id),
    titulo: row.titulo,
    descripcion: row.descripcion,
    categoriaId: toNumber(row.categoria_id),
    categoria: row.categoria_nombre
      ? { id: toNumber(row.categoria_id), nombre: row.categoria_nombre }
      : undefined,
    prioridad: row.prioridad,
    estado: row.estado,
    fechaCreacion: toIso(row.fecha_creacion),
    fechaResolucion: toIso(row.fecha_resolucion),
    usuarioId: toNumber(row.usuario_id),
    usuario: row.usuario_nombre
      ? {
          id: toNumber(row.usuario_id),
          nombre: row.usuario_nombre,
          area: row.area_nombre ?? null,
        }
      : undefined,
  };
}

export function mapArticulo(row) {
  if (!row) return null;
  const activo = Boolean(row.activo);
  const verificado = Boolean(row.verificado);
  return {
    id: toNumber(row.id),
    titulo: row.titulo,
    problema: row.problema,
    sintomas: row.sintomas,
    causa: row.causa,
    solucion: row.solucion,
    fechaCreacion: toIso(row.fecha_creacion),
    fechaActualizacion: toIso(row.fecha_actualizacion),
    activo,
    verificado,
    elegibleRag: activo && verificado,
    contenidoHash: row.contenido_hash,
    indexadoEn: toIso(row.indexado_en),
    autorId: toNumber(row.autor_id),
    autor: row.autor_nombre
      ? { id: toNumber(row.autor_id), nombre: row.autor_nombre }
      : undefined,
  };
}

export function mapCategoria(row) {
  if (!row) return null;
  return {
    id: toNumber(row.id),
    nombre: row.nombre,
    descripcion: row.descripcion ?? null,
  };
}

export function mapArea(row) {
  if (!row) return null;
  return {
    id: toNumber(row.id),
    nombre: row.nombre,
    descripcion: row.descripcion ?? null,
    activo: Boolean(row.activo),
  };
}

export function mapUsuario(row) {
  if (!row) return null;
  return {
    id: toNumber(row.id),
    nombre: row.nombre,
    correo: row.correo,
    rol: row.rol,
    areaId: toNumber(row.area_id),
    area: row.area_nombre
      ? { id: toNumber(row.area_id), nombre: row.area_nombre }
      : undefined,
    activo: Boolean(row.activo),
    creadoEn: toIso(row.creado_en),
  };
}
