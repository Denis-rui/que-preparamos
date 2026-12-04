import { getRecetaPorId } from "@/api/recetas";
import {
  guardarFavorito,
  leerFavoritos,
  quitarFavorito,
} from "@/storage/favoritos";
import type { RecetaDetalle } from "@/types/receta";
import {
  useMutation,
  useMutationState,
  useQueryClient,
} from "@tanstack/react-query";
import { useRef } from "react";
import { useListaFavoritosLocales } from "./useListaFavoritosLocales";

interface CambioFavorito {
  seleccionado: boolean;
  receta?: RecetaDetalle;
}

const ERROR_CAMBIO =
  "No pudimos guardar el cambio. Comprueba la conexión y el espacio del dispositivo e inténtalo nuevamente.";

export function useFavoritoLocal(id: string) {
  const cliente = useQueryClient();
  const bloqueado = useRef(false);
  const { lista, clave, consulta, identidad } = useListaFavoritosLocales();

  const guardado =
    consulta.data?.some((item) => item.id === Number(id)) ?? false;
  const claveMutacion = [
    "alternar-favorito-local",
    lista?.clave,
    lista?.token,
    id,
  ] as const;
  const filtroMutacion = { mutationKey: claveMutacion, exact: true };
  const pendientes = useMutationState<boolean>({
    filters: { ...filtroMutacion, status: "pending" },
    select: (mutacion) =>
      (mutacion.state.variables as CambioFavorito).seleccionado,
  });
  // El corazón responde al toque mientras se guarda la receta.
  const esFavorito =
    pendientes.length > 0 ? pendientes[pendientes.length - 1] : guardado;
  const mutacion = useMutation({
    mutationKey: claveMutacion,
    // También permite quitar favoritos sin internet.
    networkMode: "always",
    retry: false,
    mutationFn: async ({ receta, seleccionado }: CambioFavorito) => {
      if (!lista) throw new Error("No se pudo abrir la lista de favoritos.");
      const guardados = await leerFavoritos(lista);
      if (guardados.some((item) => item.id === Number(id)) === seleccionado)
        return;
      if (!seleccionado) {
        await quitarFavorito(lista, Number(id));
      } else {
        // Pedimos la receta completa para guardarla sin conexión.
        const detalle =
          receta ??
          (await cliente.fetchQuery<RecetaDetalle>({
            queryKey: ["recetas", "detalle", id],
            queryFn: ({ signal }) => getRecetaPorId(id, signal),
            staleTime: 5 * 60 * 1000,
            networkMode: "always",
            retry: false,
          }));
        await guardarFavorito(lista, detalle);
      }
    },
    // Al terminar mostramos lo guardado, también si hubo un error.
    onSettled: async () => {
      void cliente.invalidateQueries(
        { queryKey: ["favoritos-locales", "sincronizacion"] },
        { cancelRefetch: false },
      );
      await Promise.all([
        cliente.invalidateQueries({ queryKey: clave, exact: true }),
        cliente.invalidateQueries({ queryKey: ["perfil-dispositivo"] }),
      ]);
    },
  });

  const preparado =
    !!lista &&
    identidad.isSuccess &&
    !identidad.isFetching &&
    consulta.isSuccess;
  const ocupado = pendientes.length > 0;
  const errorLectura =
    identidad.isError || consulta.isError
      ? "No pudimos abrir tus favoritos locales. Vuelve a intentarlo."
      : null;
  async function alternar(
    receta?: RecetaDetalle,
    alFallar?: (mensaje: string) => void,
  ) {
    if (bloqueado.current || ocupado || cliente.isMutating(filtroMutacion) > 0)
      return;
    if (!preparado) {
      if (errorLectura) alFallar?.(errorLectura);
      return;
    }
    bloqueado.current = true;
    try {
      await mutacion.mutateAsync({ receta, seleccionado: !esFavorito });
      return true;
    } catch {
      alFallar?.(ERROR_CAMBIO);
      return false;
    } finally {
      bloqueado.current = false;
    }
  }
  const error = mutacion.isError ? ERROR_CAMBIO : errorLectura;
  return { esFavorito, ocupado, preparado, error, errorLectura, alternar };
}
