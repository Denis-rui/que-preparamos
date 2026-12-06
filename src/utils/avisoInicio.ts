import { obtenerMensajeError } from "@/utils/mensajeError";
import { isAxiosError } from "axios";

export function obtenerAvisoInicio(
  sinConexion: boolean,
  errores: unknown[],
  hayContenido: boolean,
): { titulo: string; mensaje: string } | null {
  const copia = hayContenido
    ? "Puedes seguir viendo la información que ya cargó."
    : "Conéctate a internet para cargar las categorías y recetas.";
  if (sinConexion) return { titulo: "Sin conexión", mensaje: copia };

  const fallos = errores.filter((error) => obtenerMensajeError(error) !== null);
  if (fallos.length === 0) return null;

  let mensaje: string;
  if (
    fallos.some(
      (error) => isAxiosError(error) && (error.response?.status ?? 0) >= 500,
    )
  ) {
    mensaje = "El servidor no pudo responder. Inténtalo más tarde.";
  } else if (
    fallos.some(
      (error) =>
        isAxiosError(error) &&
        !error.response &&
        ["ETIMEDOUT", "ECONNABORTED"].includes(error.code ?? ""),
    )
  ) {
    mensaje = "El servidor tardó demasiado en responder. Vuelve a intentarlo.";
  } else if (
    fallos.some(
      (error) =>
        isAxiosError(error) &&
        !error.response &&
        (error.code === "ERR_NETWORK" || error.request),
    )
  ) {
    // Una petición sin respuesta no confirma que se haya perdido internet.
    mensaje = "No pudimos conectar con el servidor. Vuelve a intentarlo.";
  } else {
    mensaje = obtenerMensajeError(fallos[0])!;
  }

  return {
    titulo: "No pudimos actualizar Inicio",
    mensaje: hayContenido ? `${mensaje} ${copia}` : mensaje,
  };
}
