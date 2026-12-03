import {
  EstadoSolicitud,
  SolicitudDetalle,
  SolicitudResumen,
  TipoSolicitud,
} from "@/types/misSolicitudes.type";
import { Datum } from "@/types/responses/misSolicitudes.response";
import { Data } from "@/types/responses/solicitudDetalle.response";

export class MapperSolicitudes {
  static fromSolicitudesResponseToSolicitudResumen(
    data: Datum,
  ): SolicitudResumen {
    return {
      id: data.id,
      recetaId: data.receta_id,
      recetaNombre: data.receta_nombre,
      tipo: data.tipo as TipoSolicitud,
      estado: data.estado as EstadoSolicitud,
      versionBase: data.version_base,
      claveIdempotencia: data.clave_idempotencia,
      motivoRechazo: data.motivo_rechazo,
      creada: data.created_at ? new Date(data.created_at) : null,
      revisada: data.revisada_en ? new Date(data.revisada_en) : null,
      cancelada: data.cancelada_en ? new Date(data.cancelada_en) : null,
    };
  }

  static fromSolicitudDestalleResposeToDetalleSolicitud(
    data: Data,
  ): SolicitudDetalle {
    return {
      id: data.id,
      recetaId: data.receta_id,
      recetaNombre: data.receta_nombre,
      tipo: data.tipo as TipoSolicitud,
      estado: data.estado as EstadoSolicitud,
      versionBase: data.version_base,
      claveIdempotencia: data.clave_idempotencia,
      motivoRechazo: data.motivo_rechazo,
      creada: data.created_at ? new Date(data.created_at) : null,
      revisada: data.revisada_en ? new Date(data.revisada_en) : null,
      cancelada: data.cancelada_en ? new Date(data.cancelada_en) : null,
      contenido: {
        nombre: data.contenido.nombre,
        descripcion: data.contenido.descripcion,
        porciones: data.contenido.porciones,
        tiempoPreparacion: data.contenido.tiempo_preparacion,
        tips: data.contenido.tips,
        imagenUrl: data.contenido.imagen_url,
        categoria: data.contenido.categoria,
        subcategoria: data.contenido.subcategoria,
        ingredientes: data.contenido.ingredientes ?? [],
        pasos: data.contenido.pasos,
      },
    };
  }
}
