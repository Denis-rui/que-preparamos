import type { DatosFormularioReceta } from "@/types/formularioRecetas";
import { AxiosError } from "axios";
import { quePreparamos } from "./cliente";
import {
  prepararContenidoReceta,
  prepararMultipartReceta,
} from "./contenidoReceta";

interface RespuestaCrearReceta {
  // La respuesta trae más campos.
  // Aquí describimos únicamente el identificador que utilizamos.
  data: {
    id: number;
  };
}

export async function crearRecetaPrivada(
  datos: DatosFormularioReceta,
): Promise<number> {
  if (!datos.imagen) {
    throw new Error("Selecciona una imagen.");
  }

  const cuerpo = await prepararMultipartReceta(
    prepararContenidoReceta(datos),
    datos.imagen,
  );

  const respuesta = await quePreparamos.post<RespuestaCrearReceta>(
    "/mis-recetas",
    cuerpo,
    {
      autenticar: true,
      timeout: 60000,
    },
  );

  // respuesta.data es el JSON recibido por Axios.
  // El data interior pertenece al contrato del backend.
  const id = respuesta.data?.data?.id;

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AxiosError(
      "El servidor no confirmó el identificador de la receta.",
      "NO_DATA",
      respuesta.config,
      respuesta.request,
      respuesta,
    );
  }

  return id;
}
