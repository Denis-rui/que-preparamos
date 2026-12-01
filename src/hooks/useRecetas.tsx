import { getRecetas } from "@/api/recetas";
import type { FiltrosRecetas } from "@/types/receta";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { useQuery } from "@tanstack/react-query";

export function useRecetas(filtros: FiltrosRecetas = {}) {
  const consulta = useQuery({
    queryKey: ["recetas", "listado", filtros],
    queryFn: ({ signal }) => getRecetas(signal, filtros),
    staleTime: 60_000,
    retry: false,
  });
  return {
    recetas: consulta.data?.data ?? [],
    meta: consulta.data?.meta,
    loading: consulta.isPending && !consulta.isPaused,
    actualizando: consulta.isFetching,
    enEspera: consulta.isPaused,
    error: obtenerMensajeError(consulta.error),
    actualizar: () => consulta.refetch(),
  };
}
