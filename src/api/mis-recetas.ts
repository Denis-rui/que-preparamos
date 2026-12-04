import { Mapper } from "@/mappers/mis-recetas.mapper";
import { DatosFormularioReceta } from "@/types/formularioRecetas";
import { DetalleMISRecetas } from "@/types/responses/detalleMisRecetas.response";
import { MisRecetas } from "@/types/responses/mis-recetas.response";
import { AxiosError } from "axios";
import { quePreparamos } from "./cliente";
import {
  prepararContenidoReceta,
  prepararMultipartReceta,
} from "./contenidoReceta";

export function obtenerUrlImagenPublicaMiReceta({
  id,
  version,
  actualizada,
  publicada,
}: {
  id: number;
  version: number;
  actualizada: Date | string | null;
  publicada: Date | string | null;
}) {
  const comparteImagenDelCatalogo =
    actualizada !== null &&
    publicada !== null &&
    new Date(actualizada).getTime() <= new Date(publicada).getTime();

  // La versión separa en caché las fotos de recetas actualizadas después de publicarse.
  return quePreparamos.getUri({
    url: `recetas/${id}/imagen`,
    params: comparteImagenDelCatalogo ? undefined : { version },
  });
}

export const obtenerMisRecetasApi = async (
  signal?: AbortSignal,
  filtro?: string,
  buscar?: string,
  pagina?: number,
  tokenEsperado?: string,
) => {
  const { data } = await quePreparamos.get<MisRecetas>("mis-recetas", {
    autenticar: true,
    tokenEsperado,
    signal,
    params: {
      filtro: filtro,
      buscar: buscar ?? undefined,
      page: pagina ?? 1,
      per_page: 15,
    },
  });
  if (
    !Array.isArray(data?.data) ||
    !data?.meta ||
    !Number.isSafeInteger(data.meta.current_page) ||
    data.meta.current_page < 1 ||
    !Number.isSafeInteger(data.meta.last_page) ||
    data.meta.last_page < 1 ||
    !Number.isSafeInteger(data.meta.total) ||
    data.meta.total < 0
  ) {
    throw new AxiosError(
      "El servidor devolvió un listado incompleto.",
      "NO_DATA",
    );
  }
  const recetas = data.data.map(Mapper.fromMisRecetasResponseToMisRecetas);
  return {
    recetas,
    paginaActual: data.meta.current_page,
    ultimapagina: data.meta.last_page,
    total: data.meta.total,
  };
};

export const obtenerDetalleMiRecetaApi = async (
  id: number,
  signal?: AbortSignal,
) => {
  const receta = await obtenerRecursoMiReceta(id, signal);

  if (esEliminacionConfirmada(receta, id)) {
    throw new AxiosError("Esta receta fue eliminada.", "RECETA_ELIMINADA");
  }

  if (
    !receta ||
    receta.id !== id ||
    (receta.visibilidad !== "privada" && receta.visibilidad !== "publicada") ||
    !Number.isSafeInteger(receta.version) ||
    receta.version < 1 ||
    !Array.isArray(receta.ingredientes) ||
    !Array.isArray(receta.pasos)
  ) {
    throw new AxiosError("La receta no está disponible", "NO_DATA");
  }

  return {
    ...receta,
    imagen_url: quePreparamos.getUri({ url: `mis-recetas/${id}/imagen` }),
  };
};

type RecursoMiReceta = DetalleMISRecetas["data"] | {
  id: number;
  visibilidad: "eliminada";
};

async function obtenerRecursoMiReceta(
  id: number,
  signal?: AbortSignal,
  tokenEsperado?: string,
) {
  const { data } = await quePreparamos.get<{ data: RecursoMiReceta }>(
    `mis-recetas/${id}`,
    { autenticar: true, signal, tokenEsperado },
  );
  return data?.data;
}

function esEliminacionConfirmada(receta: RecursoMiReceta | undefined, id: number) {
  return receta?.id === id && receta.visibilidad === "eliminada";
}

export async function consultarEliminacionMiRecetaApi(
  id: number,
  signal?: AbortSignal,
  tokenEsperado?: string,
) {
  const receta = await obtenerRecursoMiReceta(id, signal, tokenEsperado);
  if (esEliminacionConfirmada(receta, id)) return true;
  if (
    receta?.id === id &&
    (receta.visibilidad === "privada" || receta.visibilidad === "publicada")
  ) {
    return false;
  }
  throw new AxiosError("No se pudo comprobar el estado de la receta.", "NO_DATA");
}

export async function eliminarMiRecetaApi(id: number) {
  const { data } = await quePreparamos.delete<{ receta: RecursoMiReceta }>(
    `mis-recetas/${id}`,
    { autenticar: true },
  );
  if (!esEliminacionConfirmada(data?.receta, id)) {
    throw new AxiosError("No se pudo confirmar la eliminación.", "NO_DATA");
  }
}

export const actualizarMiRecetaApi = async (
  id: number,
  version: number,
  datos: DatosFormularioReceta,
  comprobarCuenta: () => void,
) => {
  const contenido = { ...prepararContenidoReceta(datos), version };
  const imagen = datos.imagen;

  const cuerpo = imagen
    ? await prepararMultipartReceta(contenido, imagen)
    : contenido;

  comprobarCuenta();

  const { data } = await quePreparamos.request<DetalleMISRecetas>({
    url: `mis-recetas/${id}`,
    method: imagen ? "PUT" : "PATCH",
    data: cuerpo,
    autenticar: true,
    timeout: imagen ? 60000 : 15000,
  });

  if (
    data?.data?.id !== id ||
    !Number.isSafeInteger(data.data.version) ||
    data.data.version <= version
  ) {
    throw new AxiosError("Respuesta incompleta al actualizar.", "NO_DATA");
  }
};
