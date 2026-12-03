import { DatosFormularioReceta } from "@/types/formularioRecetas";
import { MisRecetas } from "@/types/mis-recetas";
import { Data } from "@/types/responses/detalleMisRecetas.response";
import { Datum } from "@/types/responses/mis-recetas.response";

export class Mapper {
  static fromMisRecetasResponseToMisRecetas(data: Datum): MisRecetas {
    return {
      id: data.id,
      nombre: data.nombre,
      imagen_url: data.imagen_url,
      visibilidad: data.visibilidad,
      version: data.version,
      solicitud_pendiente: data.solicitud_pendiente
        ? {
            id: data.solicitud_pendiente.id,
            tipo: data.solicitud_pendiente.tipo,
            estado: data.solicitud_pendiente.estado,
            solicitudCreada: new Date(data.solicitud_pendiente.created_at),
          }
        : null,
      creada: new Date(data.created_at),
      actualizada: new Date(data.updated_at),
      publicada: data.publicada_en ? new Date(data.publicada_en) : null,
      eliminacion:
        data.visibilidad === "eliminada"
          ? {
              fecha: data.deleted_at ? new Date(data.deleted_at) : null,
              tipo: data.tipo_eliminacion ?? null,
              motivo: data.motivo_eliminacion ?? null,
            }
          : null,
    };
  }

  // Adapta el detalle de Laravel a los campos que usan Crear y Editar.

  static detalleAFormulario(receta: Data): DatosFormularioReceta {
    return {
      nombre: receta.nombre,
      descripcion: receta.descripcion,

      porciones: String(receta.porciones),
      tiempoPreparacion: String(receta.tiempo_preparacion),
      tips: receta.tips ?? "",

      categoriaId: receta.categoria?.id ?? null,
      subcategoriaId: receta.subcategoria?.id ?? null,

      ingredientes: receta.ingredientes.map((item) => ({
        id: item.ingrediente_id,
        nombre: item.nombre,
        cantidad: item.cantidad === null ? "" : String(item.cantidad),
        unidad: item.unidad ?? "",
        notas: item.notas ?? "",
      })),

      pasos: receta.pasos.map((paso) => ({
        id: paso.orden,
        instruccion: paso.instruccion,
      })),

      imagen: null,
    };
  }
}
