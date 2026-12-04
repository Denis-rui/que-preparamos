import { identificarListaFavoritos, leerFavoritos } from "@/storage/favoritos";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo } from "react";

function reintentarLectura(fallos: number, error: unknown) {
  if (__DEV__ && fallos === 0) {
    console.warn(
      "No se pudieron leer los favoritos:",
      error instanceof Error ? error.message : "Error desconocido",
    );
  }
  // Reintentamos una vez los fallos locales, sin repetir peticiones de la API.
  return fallos < 1 && !isAxiosError(error) && !(error instanceof SyntaxError);
}

// Compartimos los favoritos entre pantallas con Query.
export function useIdentidadFavoritos() {
  return useQuery({
    queryKey: ["favoritos-locales", "lista"],
    queryFn: identificarListaFavoritos,
    networkMode: "always",
    retry: reintentarLectura,
    retryDelay: 500,
    refetchOnReconnect: "always",
    gcTime: 0,
    staleTime: Infinity,
  });
}

export function useListaFavoritosLocales() {
  const cliente = useQueryClient();
  const identidad = useIdentidadFavoritos();
  const lista = identidad.data;
  const clave = useMemo(
    () =>
      ["favoritos-locales", "contenido", lista?.clave, lista?.token] as const,
    [lista?.clave, lista?.token],
  );
  const consulta = useQuery({
    queryKey: clave,
    queryFn: () => leerFavoritos(lista!),
    enabled: !!lista,
    networkMode: "always",
    retry: reintentarLectura,
    retryDelay: 500,
    refetchOnReconnect: "always",
  });
  const { refetch: identificar } = identidad;
  const { refetch: actualizar } = consulta;
  useFocusEffect(
    useCallback(() => {
      void identificar({ cancelRefetch: false });
      if (lista) void actualizar({ cancelRefetch: false });
      if (lista?.token)
        void cliente.refetchQueries(
          {
            queryKey: [
              "favoritos-locales",
              "sincronizacion",
              lista.clave,
              lista.token,
            ],
            exact: true,
            stale: true,
          },
          { cancelRefetch: false },
        );
    }, [identificar, actualizar, lista, cliente]),
  );

  return { lista, clave, consulta, identidad };
}
