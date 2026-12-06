import { getRecetas } from "@/api/recetas";
import type { FiltrosRecetas, RecetaResumen } from "@/types/receta";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo, useRef } from "react";

export function useRecetas(filtros: FiltrosRecetas = {}) {
  const cargandoSiguiente = useRef(false);
  const consulta = useInfiniteQuery({
    queryKey: ["recetas", "listado", "infinito", filtros],
    queryFn: ({ signal, pageParam }) => getRecetas(signal, filtros, pageParam),
    initialPageParam: 1,
    getNextPageParam: (ultimaPagina) => {
      const { current_page, last_page } = ultimaPagina.meta;
      return current_page < last_page ? current_page + 1 : undefined;
    },
    staleTime: 60_000,
    retry: false,
  });
  const recetas = useMemo(() => {
    // Un cambio en el catálogo entre páginas no debe duplicar tarjetas.
    const unicas = new Map<number, RecetaResumen>();
    for (const pagina of consulta.data?.pages ?? []) {
      for (const receta of pagina.data) unicas.set(receta.id, receta);
    }
    return [...unicas.values()];
  }, [consulta.data]);

  async function cargarMas(reintentar = false) {
    if (
      cargandoSiguiente.current ||
      consulta.isFetching ||
      consulta.isPaused ||
      !consulta.hasNextPage ||
      (consulta.isFetchNextPageError && !reintentar)
    )
      return;
    cargandoSiguiente.current = true;
    try {
      await consulta.fetchNextPage({ cancelRefetch: false });
    } finally {
      cargandoSiguiente.current = false;
    }
  }

  return {
    recetas,
    meta: consulta.data?.pages[0]?.meta,
    loading: consulta.isPending && !consulta.isPaused,
    actualizando: consulta.isFetching && !consulta.isFetchingNextPage,
    enEspera: consulta.isPaused,
    error: consulta.isFetchNextPageError
      ? null
      : obtenerMensajeError(consulta.error),
    errorCargaMas: consulta.isFetchNextPageError
      ? obtenerMensajeError(consulta.error)
      : null,
    cargandoMas: consulta.isFetchingNextPage,
    hayMas: consulta.hasNextPage,
    cargarMas,
    actualizar: () => consulta.refetch({ cancelRefetch: false }),
  };
}
