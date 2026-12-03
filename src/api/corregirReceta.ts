import { MapperSolicitudes } from "@/mappers/mis-solicitudes.mapper";
import type { DatosFormularioReceta } from "@/types/formularioRecetas";
import { ESTADOS_SOLICITUD } from "@/types/misSolicitudes.type";
import type { Datum } from "@/types/responses/misSolicitudes.response";
import { AxiosError } from "axios";
import { quePreparamos } from "./cliente";
import { adjuntarImagenReceta, type ContenidoReceta } from "./contenidoReceta";

export interface PeticionCorreccion {
  clave_idempotencia: string;
  version_base: number;
  contenido: ContenidoReceta & { imagen?: string };
}

export async function subirImagenCorreccion(
  recetaId: number,
  imagen: NonNullable<DatosFormularioReceta["imagen"]>,
  comprobarCuenta: () => void,
) {
  const cuerpo = new FormData();
  await adjuntarImagenReceta(cuerpo, imagen);
  comprobarCuenta();

  const { data } = await quePreparamos.post<{ imagen: string }>(
    `mis-recetas/${recetaId}/imagen`,
    cuerpo,
    { autenticar: true, timeout: 60000 },
  );

  if (typeof data?.imagen !== "string" || !data.imagen.trim()) {
    throw new AxiosError(
      "No se pudo confirmar la subida de la imagen.",
      "NO_DATA",
    );
  }
  return data.imagen;
}

export async function enviarCorreccionApi(
  recetaId: number,
  propuesta: PeticionCorreccion,
) {
  const { data } = await quePreparamos.post<{ solicitud: Datum }>(
    `mis-recetas/${recetaId}/corregir`,
    propuesta,
    { autenticar: true },
  );

  const solicitud = data?.solicitud;
  if (
    !solicitud ||
    !Number.isSafeInteger(solicitud.id) ||
    solicitud.id <= 0 ||
    solicitud.receta_id !== recetaId ||
    solicitud.tipo !== "correccion" ||
    !Object.hasOwn(ESTADOS_SOLICITUD, solicitud.estado)
  ) {
    throw new AxiosError(
      "No se pudo confirmar el envío de la corrección.",
      "NO_DATA",
    );
  }
  return MapperSolicitudes.fromSolicitudesResponseToSolicitudResumen(solicitud);
}
