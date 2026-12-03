import { MapperSolicitudes } from "@/mappers/mis-solicitudes.mapper";
import type {
  FiltroEstadoSolicitud,
  PaginaSolicitudes,
  SolicitudDetalle,
  SolicitudResumen,
} from "@/types/misSolicitudes.type";
import type {
  Datum,
  MisSolicitudes,
} from "@/types/responses/misSolicitudes.response";
import type { DetalleSolicitud } from "@/types/responses/solicitudDetalle.response";
import { AxiosError } from "axios";
import { quePreparamos } from "./cliente";

interface CancelacionResponse {
  mensaje: string;
  solicitud: Datum;
}

export interface CancelacionSolicitud {
  mensaje: string;
  solicitud: SolicitudResumen;
}

export async function obtenerMisSolicitudes(
  pagina: number,
  signal: AbortSignal,
  estado: FiltroEstadoSolicitud,
  tokenEsperado?: string,
): Promise<PaginaSolicitudes> {
  const { data } = await quePreparamos.get<MisSolicitudes>("mis-solicitudes", {
    autenticar: true,
    tokenEsperado,
    signal,
    params: { estado, page: pagina, per_page: 15 },
  });

  if (
    !Array.isArray(data?.data) ||
    !Number.isSafeInteger(data.meta?.current_page) ||
    !Number.isSafeInteger(data.meta?.last_page)
  ) {
    throw new AxiosError(
      "El listado de solicitudes está incompleto.",
      "NO_DATA",
    );
  }

  return {
    solicitudes: data.data.map(
      MapperSolicitudes.fromSolicitudesResponseToSolicitudResumen,
    ),
    paginaActual: data.meta.current_page,
    ultimaPagina: data.meta.last_page,
  };
}

export async function obtenerSolicitud(
  id: number,
  signal: AbortSignal,
  tokenEsperado?: string,
): Promise<SolicitudDetalle> {
  const ruta = "mis-solicitudes/" + id;
  const { data } = await quePreparamos.get<DetalleSolicitud>(ruta, {
    autenticar: true,
    tokenEsperado,
    signal,
  });

  const solicitud = data?.data;
  if (
    solicitud?.id !== id ||
    (solicitud.contenido?.ingredientes !== null &&
      !Array.isArray(solicitud.contenido?.ingredientes)) ||
    !Array.isArray(solicitud.contenido?.pasos)
  ) {
    throw new AxiosError(
      "El detalle de la solicitud está incompleto.",
      "NO_DATA",
    );
  }

  const detalle =
    MapperSolicitudes.fromSolicitudDestalleResposeToDetalleSolicitud(solicitud);
  return {
    ...detalle,
    contenido: {
      ...detalle.contenido,
      imagenUrl: quePreparamos.getUri({ url: ruta + "/imagen" }),
    },
  };
}

export async function cancelarSolicitud(
  id: number,
  tokenEsperado: string,
): Promise<CancelacionSolicitud> {
  const { data } = await quePreparamos.post<CancelacionResponse>(
    "mis-solicitudes/" + id + "/cancelar",
    undefined,
    { autenticar: true, tokenEsperado },
  );

  if (
    data?.solicitud?.id !== id ||
    data.solicitud.estado !== "cancelada" ||
    !Number.isSafeInteger(data.solicitud.receta_id)
  ) {
    throw new AxiosError("No se pudo confirmar la cancelación.", "NO_DATA");
  }

  return {
    mensaje: data.mensaje,
    solicitud: MapperSolicitudes.fromSolicitudesResponseToSolicitudResumen(
      data.solicitud,
    ),
  };
}
