import { sincronizarFavoritos } from "@/storage/sincronizarFavoritos";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";
import { useIdentidadFavoritos } from "./useListaFavoritosLocales";

export function useSincronizarFavoritos(vigilarApp = true) {
  const cliente = useQueryClient();
  const identidad = useIdentidadFavoritos();
  const lista = identidad.data;
  const consulta = useQuery({
    queryKey: [
      "favoritos-locales",
      "sincronizacion",
      lista?.clave,
      lista?.token,
    ],
    enabled: !!lista?.token,
    networkMode: "online",
    retry: false,
    staleTime: 20_000,
    refetchOnReconnect: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: vigilarApp
      ? (consulta) => (consulta.state.data?.pendientes ? 15_000 : 60_000)
      : false,
    queryFn: async () => {
      try {
        return await sincronizarFavoritos(lista!, (items) => {
          cliente.setQueryData(
            ["favoritos-locales", "contenido", lista!.clave, lista!.token],
            items,
          );
        });
      } finally {
        await Promise.all([
          cliente.invalidateQueries({
            queryKey: [
              "favoritos-locales",
              "contenido",
              lista!.clave,
              lista!.token,
            ],
            exact: true,
          }),
          cliente.invalidateQueries({ queryKey: ["perfil-dispositivo"] }),
        ]);
      }
    },
  });
  useEffect(() => {
    if (!vigilarApp) return;
    const suscripcion = AppState.addEventListener("change", (estado) => {
      if (estado !== "active") return;
      void cliente.invalidateQueries({
        queryKey: ["favoritos-locales", "lista"],
        exact: true,
      });
      void cliente.invalidateQueries(
        { queryKey: ["favoritos-locales", "sincronizacion"] },
        { cancelRefetch: false },
      );
    });
    return () => suscripcion.remove();
  }, [cliente, vigilarApp]);
  return consulta;
}
