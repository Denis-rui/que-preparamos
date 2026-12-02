import type {
  Data,
  SolicitudPendiente,
} from "@/types/responses/detalleMisRecetas.response";
import { AxiosError } from "axios";
import { quePreparamos } from "./cliente";

export type EstadoPublicacion =
  | "publicada"
  | "pendiente"
  | "rechazada"
  | "aprobada"
  | "cancelada";

type DatosRecetaPublicada = Pick<Data, "id" | "visibilidad"> &
  Partial<Pick<Data, "version" | "publicada_en" | "updated_at">>;

export type ResultadoPublicacion =
  | { estado: "publicada"; receta: DatosRecetaPublicada }
  | { estado: "pendiente"; solicitud: SolicitudPendiente }
  | { estado: "aprobada" | "rechazada" | "cancelada" };

interface RespuestaPublicacion {
  receta?: DatosRecetaPublicada;
  solicitud?: {
    id: number;
    receta_id: number;
    tipo: string;
    estado: string;
    created_at?: string | null;
  };
}

export const publicarReceta = async (
  recetaId: number,
  clave: string,
): Promise<ResultadoPublicacion> => {
  const respuesta = await quePreparamos.post<RespuestaPublicacion>(
    `/mis-recetas/${recetaId}/publicar`,
    {
      clave_idempotencia: clave,
    },
    {
      autenticar: true,
    },
  );
  const json = respuesta.data;

  if (
    json?.receta?.id === recetaId &&
    json.receta.visibilidad === "publicada"
  ) {
    return { estado: "publicada", receta: json.receta };
  }

  const solicitud = json?.solicitud;
  if (
    solicitud &&
    Number.isSafeInteger(solicitud.id) &&
    solicitud.id > 0 &&
    solicitud.receta_id === recetaId &&
    solicitud.tipo === "publicacion"
  ) {
    switch (solicitud.estado) {
      case "pendiente":
        return {
          estado: "pendiente",
          solicitud: {
            id: solicitud.id,
            tipo: "publicacion",
            estado: "pendiente",
            created_at: solicitud.created_at ?? null,
          },
        };
      case "rechazada":
      case "aprobada":
      case "cancelada":
        return { estado: solicitud.estado };
    }
  }
  throw new AxiosError(
    "No se pudo confirmar el estado de la publicacion",
    "NO_DATA",
    respuesta.config,
    respuesta.request,
    respuesta,
  );
};
