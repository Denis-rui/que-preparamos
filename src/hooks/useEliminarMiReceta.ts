import {
  consultarEliminacionMiRecetaApi,
  eliminarMiRecetaApi,
  type obtenerMisRecetasApi,
} from "@/api/mis-recetas";
import { CLAVE_SESION } from "@/config/cliente-query";
import type { MisRecetas } from "@/types/mis-recetas";
import type { Perfil } from "@/types/perfil";
import { obtenerMensajeError } from "@/utils/mensajeError";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { AxiosError, isAxiosError } from "axios";
import type { IniciarAvisoReceta } from "./useAvisoOperacionReceta";
import { esFalloDeConexion, useConexion } from "./useConexion";

type PaginaMisRecetas = Awaited<ReturnType<typeof obtenerMisRecetasApi>>;

export default function useEliminarMiReceta(
  usuarioId: number,
  iniciarAviso: IniciarAvisoReceta,
) {
  const cliente = useQueryClient();
  const { sinConexion } = useConexion();
  const claveMutacion = ["eliminar-mi-receta", usuarioId] as const;
  const claveListas = ["mis-recetas", usuarioId] as const;
  const cuentaVigente = () =>
    cliente.getQueryData<Perfil | null>(CLAVE_SESION)?.id === usuarioId;

  const mutacion = useMutation({
    mutationKey: claveMutacion,
    mutationFn: async (receta: MisRecetas) => {
      if (!cuentaVigente()) {
        throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
      }
      try {
        await eliminarMiRecetaApi(receta.id);
      } catch (error) {
        if (cuentaVigente() && requiereComprobar(error)) {
          const confirmada = await consultarEliminacionMiRecetaApi(
            receta.id,
          ).catch(() => false);
          if (confirmada) return;
        }
        throw error;
      }
    },
    networkMode: "always",
    retry: false,
    onSuccess: async (_, receta) => {
      if (!cuentaVigente()) return;
      const listasVigentes = {
        queryKey: claveListas,
        predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
          queryKey[2] !== "eliminadas",
      };
      await cliente.cancelQueries(listasVigentes);
      if (!cuentaVigente()) return;

      cliente.setQueriesData<InfiniteData<PaginaMisRecetas>>(
        listasVigentes,
        (listado) => {
          if (
            !listado?.pages.some((pagina) =>
              pagina.recetas.some((item) => item.id === receta.id),
            )
          ) {
            return listado;
          }
          return {
            ...listado,
            pages: listado.pages.map((pagina) => ({
              ...pagina,
              recetas: pagina.recetas.filter((item) => item.id !== receta.id),
              total: Math.max(0, pagina.total - 1),
            })),
          };
        },
      );

      void cliente.invalidateQueries({ queryKey: claveListas });
      void cliente.invalidateQueries({
        queryKey: ["mis-recetas-detalle", usuarioId, receta.id],
      });
      void cliente.invalidateQueries({
        queryKey: ["mis-solicitudes", usuarioId],
      });
      if (receta.solicitud_pendiente) {
        void cliente.invalidateQueries({
          queryKey: [
            "mis-solicitudes-detalle",
            usuarioId,
            receta.solicitud_pendiente.id,
          ],
        });
      }
      if (receta.visibilidad === "publicada") {
        void cliente.invalidateQueries({ queryKey: ["recetas"] });
      }
    },
  });

  function eliminar(receta: MisRecetas) {
    if (
      !sinConexion &&
      cuentaVigente() &&
      (receta.visibilidad === "privada" ||
        receta.visibilidad === "publicada") &&
      cliente.isMutating({ mutationKey: claveMutacion, exact: true }) === 0
    ) {
      const notificar = iniciarAviso();
      mutacion.mutate(receta, {
        onSuccess: () => {
          if (!cuentaVigente()) return;
          notificar({
            tipo: "exito",
            mensaje: `La receta "${receta.nombre}" se eliminó.`,
          });
        },
        onError: (error) => {
          if (!cuentaVigente()) return;
          notificar({
            tipo: "error",
            mensaje:
              obtenerMensajeError(error) ??
              "No pudimos confirmar la eliminación.",
          });
        },
      });
    }
  }

  return { mutacion, eliminar };
}

function requiereComprobar(error: unknown) {
  if (!isAxiosError(error)) return false;
  const estado = error.response?.status;
  return (
    esFalloDeConexion(error) ||
    estado === 422 ||
    (estado !== undefined && estado >= 500) ||
    error.code === "NO_DATA" ||
    error.code === "ERR_BAD_RESPONSE"
  );
}
