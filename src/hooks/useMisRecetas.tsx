import { obtenerMisRecetasApi } from "@/api/mis-recetas";
import { obtenerMisSolicitudes, obtenerSolicitud } from "@/api/misSolicitudes";
import { CLAVE_SESION } from "@/config/cliente-query";
import { obtenerSesionRecordada } from "@/storage/token";
import type { FiltroMisRecetas } from "@/types/mis-recetas";
import type { SolicitudDetalle } from "@/types/misSolicitudes.type";
import type { Perfil } from "@/types/perfil";
import {
  INTERVALO_SOLICITUD_PENDIENTE,
  invalidarConsultasDeRevision,
} from "@/utils/consultasRevisionReceta";
import {
  onlineManager,
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { AppState } from "react-native";
import useCabecerasImagenReceta from "./useCabecerasImagenReceta";
import { useConexion } from "./useConexion";

type PaginaMisRecetas = Awaited<ReturnType<typeof obtenerMisRecetasApi>>;

const useMisRecetas = (
  usuarioId: number,
  filtro: FiltroMisRecetas,
  buscar?: string,
  habilitado = true,
) => {
  const cliente = useQueryClient();
  const { sinConexion } = useConexion();
  const listaHabilitada =
    habilitado && Number.isSafeInteger(usuarioId) && usuarioId > 0;
  const vigentes = filtro !== "eliminadas";

  const { cabecerasImagen, errorCabeceraImagen } =
    useCabecerasImagenReceta(usuarioId);

  const consultaGuardada = useInfiniteQuery({
    queryKey: ["mis-recetas", usuarioId, filtro, buscar],
    enabled: listaHabilitada,
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const token = await obtenerTokenDeCuenta(cliente, usuarioId);
      const resultado = await obtenerMisRecetasApi(
        signal,
        filtro,
        buscar,
        pageParam,
        token,
      );
      if (!cuentaVigente(cliente, usuarioId)) {
        throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
      }
      return resultado;
    },

    getNextPageParam: (ultimaPagina) => {
      if (ultimaPagina.paginaActual < ultimaPagina.ultimapagina) {
        return ultimaPagina.paginaActual + 1;
      }
      return undefined;
    },
    networkMode: "online",
    retry: 1,
    staleTime: 1000 * 60 * 5, // 5 minutos
    gcTime: 1000 * 60 * 15, // 15 minutos
    refetchOnMount: filtro === "eliminadas" ? "always" : true,
    refetchOnReconnect: !vigentes,
    refetchOnWindowFocus: false,
  });

  const { refetch } = consultaGuardada;

  useFocusEffect(
    useCallback(() => {
      if (!vigentes || !listaHabilitada || sinConexion) return;

      let detener: (() => void) | undefined;

      function activar() {
        if (detener) return;
        const controlador = new AbortController();
        const { signal } = controlador;
        let consultando = false;
        const puedeConsultar = () =>
          !signal.aborted &&
          onlineManager.isOnline() &&
          cuentaVigente(cliente, usuarioId);

        async function actualizar(alRegresar: boolean) {
          if (consultando || !puedeConsultar()) return;
          const listado = cliente.getQueryData<InfiniteData<PaginaMisRecetas>>([
            "mis-recetas",
            usuarioId,
            filtro,
            buscar,
          ]);
          const pendientes = new Map<number, number>();
          for (const pagina of listado?.pages ?? []) {
            for (const receta of pagina.recetas) {
              const solicitud = receta.solicitud_pendiente;
              if (solicitud?.estado === "pendiente") {
                pendientes.set(solicitud.id, receta.id);
              }
            }
          }

          consultando = true;
          let huboCambios = false;
          try {
            if (pendientes.size > 0) {
              const token = await obtenerTokenDeCuenta(cliente, usuarioId);
              if (!puedeConsultar()) return;
              const cambios = await confirmarCambiosDeRevision(
                pendientes,
                signal,
                token,
              );
              if (cambios.length > 0 && puedeConsultar()) {
                invalidarConsultasDeRevision(cliente, usuarioId, cambios);
                huboCambios = true;
              }
            }
          } catch {
            // Un fallo del seguimiento no cambia el estado de las tarjetas.
          } finally {
            if (alRegresar && !huboCambios && puedeConsultar()) {
              await refetch({ cancelRefetch: false });
            }
            consultando = false;
          }
        }

        void actualizar(true);
        const intervalo = setInterval(() => {
          void actualizar(false);
        }, INTERVALO_SOLICITUD_PENDIENTE);
        detener = () => {
          controlador.abort();
          clearInterval(intervalo);
          detener = undefined;
        };
      }

      if (AppState.currentState === "active") activar();
      const suscripcion = AppState.addEventListener("change", (estado) => {
        if (estado === "active") activar();
        else detener?.();
      });

      return () => {
        suscripcion.remove();
        detener?.();
      };
    }, [
      buscar,
      cliente,
      filtro,
      listaHabilitada,
      refetch,
      sinConexion,
      usuarioId,
      vigentes,
    ]),
  );

  const recetas =
    consultaGuardada.data?.pages.flatMap((pagina) => pagina.recetas) ?? [];

  return {
    consultaGuardada,
    recetas,
    cabecerasImagen,
    errorCabeceraImagen,
    sinConexion,
  };
};

function cuentaVigente(cliente: QueryClient, usuarioId: number) {
  return cliente.getQueryData<Perfil | null>(CLAVE_SESION)?.id === usuarioId;
}

async function obtenerTokenDeCuenta(cliente: QueryClient, usuarioId: number) {
  const sesion = await obtenerSesionRecordada();
  if (sesion?.perfil.id !== usuarioId || !cuentaVigente(cliente, usuarioId)) {
    throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
  }
  return sesion.token;
}

async function confirmarCambiosDeRevision(
  pendientes: Map<number, number>,
  signal: AbortSignal,
  token: string,
) {
  // La ausencia en una sola página no confirma que la solicitud haya cambiado.
  for (let pagina = 1; pendientes.size > 0; pagina++) {
    signal.throwIfAborted();
    const pendientesServidor = await obtenerMisSolicitudes(
      pagina,
      signal,
      "pendiente",
      token,
    );
    for (const solicitud of pendientesServidor.solicitudes) {
      pendientes.delete(solicitud.id);
    }
    if (pagina >= pendientesServidor.ultimaPagina) break;
  }

  signal.throwIfAborted();
  const resultados = await Promise.allSettled(
    Array.from(pendientes, async ([id, recetaId]) => {
      const solicitud = await obtenerSolicitud(id, signal, token);
      return solicitud.recetaId === recetaId &&
        (solicitud.estado === "aprobada" ||
          solicitud.estado === "rechazada" ||
          solicitud.estado === "cancelada")
        ? solicitud
        : undefined;
    }),
  );

  return resultados
    .filter(
      (resultado): resultado is PromiseFulfilledResult<SolicitudDetalle> =>
        resultado.status === "fulfilled" && resultado.value !== undefined,
    )
    .map(({ value }) => value);
}

export default useMisRecetas;
