import {
  cancelarSolicitud,
  obtenerMisSolicitudes,
  obtenerSolicitud,
} from "@/api/misSolicitudes";
import { CLAVE_SESION } from "@/config/cliente-query";
import { obtenerSesionRecordada } from "@/storage/token";
import { MisRecetas } from "@/types/mis-recetas";
import {
  FiltroEstadoSolicitud,
  PaginaSolicitudes,
  SolicitudDetalle,
} from "@/types/misSolicitudes.type";
import { Perfil } from "@/types/perfil";
import { Data } from "@/types/responses/detalleMisRecetas.response";
import {
  InfiniteData,
  QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { AxiosError, isAxiosError } from "axios";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { esFalloDeConexion, useConexion } from "./useConexion";

const INTERVALO_SOLICITUD_PENDIENTE = 60_000;

const useMisSolicitudes = (usuarioId: number, estado: FiltroEstadoSolicitud) => {
  const cliente = useQueryClient();

  const { sinConexion } = useConexion();
  const consulta = useInfiniteQuery({
    queryKey: [...claveHistorial(usuarioId), estado],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      comprobarCuenta(cliente, usuarioId);
      const pagina = await obtenerMisSolicitudes(pageParam, signal, estado);
      comprobarCuenta(cliente, usuarioId);
      return pagina;
    },
    getNextPageParam: ({ paginaActual, ultimaPagina }) =>
      paginaActual < ultimaPagina ? paginaActual + 1 : undefined,
    retry: false,
    gcTime: 0,
  });

  const { refetch } = consulta;

  const actualizar = useCallback(() => {
    if (!sinConexion) void refetch({ cancelRefetch: false });
  }, [refetch, sinConexion]);

  useActualizarAlVolver(actualizar);

  return {
    consulta,
    sinConexion,
    actualizar,
    sinAcceso: accesoPerdido(consulta.error),
  };
};

export default useMisSolicitudes;

export const useDetalleSolicitud = (usuarioId: number, id: number) => {
  const cliente = useQueryClient();
  const { sinConexion } = useConexion();
  const clave = ["mis-solicitudes-detalle", usuarioId, id] as const;

  const bloqueo = useRef(false);
  const [detalleVisible, setDetalleVisible] = useState(false);
  const [refrescandoManualmente, setRefrescandoManualmente] = useState(false);

  const consulta = useQuery({
    queryKey: clave,
    queryFn: async ({ signal }) => {
      comprobarCuenta(cliente, usuarioId);
      const vigente = await obtenerSolicitud(id, signal);
      comprobarCuenta(cliente, usuarioId);

      const cambioEnHistorial = cliente
        .getQueriesData<InfiniteData<PaginaSolicitudes>>({
          queryKey: claveHistorial(usuarioId),
        })
        .some(([, historial]) =>
          historial?.pages.some((pagina) =>
            pagina.solicitudes.some(
              (solicitud) =>
                solicitud.id === id && solicitud.estado !== vigente.estado,
            ),
          ),
        );
      const receta = cliente.getQueryData<Data>([
        "mis-recetas-detalle",
        usuarioId,
        vigente.recetaId,
      ]);
      const estadoAnterior =
        cliente.getQueryData<SolicitudDetalle>(clave)?.estado;

      const cambio =
        (estadoAnterior !== undefined && estadoAnterior !== vigente.estado) ||
        cambioEnHistorial;

      const sigueEnRevision =
        vigente.estado !== "pendiente" &&
        (receta?.solicitud_pendiente?.id === id ||
          cliente
            .getQueriesData<InfiniteData<{ recetas: MisRecetas[] }>>({
              queryKey: ["mis-recetas", usuarioId],
            })
            .some(([, listado]) =>
              listado?.pages.some((pagina) =>
                pagina.recetas.some(
                  (item) => item.solicitud_pendiente?.id === id,
                ),
              ),
            ));

      const aprobacionDetectada =
        vigente.estado === "aprobada" && estadoAnterior !== "aprobada";

      if (cambio || sigueEnRevision || aprobacionDetectada) {
        invalidarRelacionadas(cliente, usuarioId, vigente.recetaId);
        if (vigente.estado === "aprobada") {
          const idReceta = vigente.recetaId;
          void cliente.invalidateQueries({
            queryKey: ["recetas"],
            predicate: ({ queryKey: [, tipo, id] }) =>
              tipo === "listado" ||
              tipo === "aleatorias" ||
              (tipo === "detalle" && (id === idReceta || id === String(idReceta))),
          });
        }
      }

      return vigente;
    },
    retry: false,
    gcTime: 0,
    refetchInterval:
      detalleVisible && !sinConexion
        ? ({ state }) =>
            state.data?.estado === "pendiente" && !accesoPerdido(state.error)
              ? INTERVALO_SOLICITUD_PENDIENTE
              : false
        : false,
  });
  const { refetch } = consulta;
  const actualizar = useCallback(async () => {
    if (!sinConexion) await refetch({ cancelRefetch: false });
  }, [refetch, sinConexion]);

  async function refrescarManualmente() {
    if (sinConexion) return;
    setRefrescandoManualmente(true);
    try {
      await actualizar();
    } finally {
      setRefrescandoManualmente(false);
    }
  }

  useActualizarAlVolver(actualizar, setDetalleVisible);

  const mutacion = useMutation({
    mutationFn: async () => {
      comprobarCuenta(cliente, usuarioId);
      const sesion = await obtenerSesionRecordada();
      comprobarCuenta(cliente, usuarioId);
      if (sesion?.perfil.id !== usuarioId) {
        throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
      }
      return cancelarSolicitud(id, sesion.token);
    },

    retry: false,
    networkMode: "always",
    onSuccess: async ({ solicitud }) => {
      if (!cuentaVigente(cliente, usuarioId)) return;
      await cliente.cancelQueries({
        queryKey: clave,
        exact: true,
      });
      if (!cuentaVigente(cliente, usuarioId)) return;
      cliente.setQueryData<SolicitudDetalle>(
        clave,
        (detalle) => detalle && { ...detalle, ...solicitud },
      );
      invalidarRelacionadas(cliente, usuarioId, solicitud.recetaId);
    },
    onError: (error) => {
      const fallo = isAxiosError(error) ? error : undefined;
      if (!cuentaVigente(cliente, usuarioId) || fallo?.code === "SESION_CAMBIADA") {
        return;
      }
      const codigo = fallo?.response?.status;
      if (
        codigo === 422 ||
        accesoPerdido(error) ||
        esFalloDeConexion(error) ||
        (codigo !== undefined && codigo >= 500) ||
        fallo?.code === "NO_DATA" ||
        fallo?.code === "ERR_BAD_RESPONSE"
      ) {
        return cliente.invalidateQueries({
          queryKey: clave,
          exact: true,
        });
      }
    },
  });

  const solicitud = accesoPerdido(consulta.error) ? undefined : consulta.data;

  const puedeCancelar =
    solicitud?.estado === "pendiente" &&
    !sinConexion &&
    consulta.isSuccess &&
    !refrescandoManualmente &&
    !consulta.isPaused &&
    !mutacion.isPending;

  async function cancelar() {
    if (bloqueo.current || !puedeCancelar) return;
    bloqueo.current = true;

    try {
      await mutacion.mutateAsync();
    } catch {
      // La pantalla muestra el error registrado por la mutación.
    } finally {
      bloqueo.current = false;
    }
  }
  return {
    consulta,
    solicitud,
    sinConexion,
    actualizar,
    refrescandoManualmente,
    refrescarManualmente,
    puedeCancelar,
    cancelar,
    mutacion,
  };
};
const claveHistorial = (usuarioId: number) =>
  ["mis-solicitudes", usuarioId] as const;

function cuentaVigente(cliente: QueryClient, usuarioId: number) {
  return cliente.getQueryData<Perfil | null>(CLAVE_SESION)?.id === usuarioId;
}
function comprobarCuenta(cliente: QueryClient, usuarioId: number) {
  if (!cuentaVigente(cliente, usuarioId)) {
    throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
  }
}
function accesoPerdido(error: unknown) {
  return (
    isAxiosError(error) &&
    ([401, 403, 404].includes(error.response?.status ?? 0) ||
      error.code === "SESION_CAMBIADA" ||
      error.code === "SESION_NO_ENCONTRADA")
  );
}

const useActualizarAlVolver = (
  actualizar: () => void,
  alCambiarVisibilidad?: (visible: boolean) => void,
) => {
  useFocusEffect(
    useCallback(() => {
      actualizar();
      let anterior = AppState.currentState;
      alCambiarVisibilidad?.(anterior === "active");
      const suscripcion = AppState.addEventListener("change", (estado) => {
        alCambiarVisibilidad?.(estado === "active");
        if (estado === "active" && anterior !== "active") actualizar();
        anterior = estado;
      });
      return () => {
        suscripcion.remove();
        alCambiarVisibilidad?.(false);
      };
    }, [actualizar, alCambiarVisibilidad]),
  );
};

const invalidarRelacionadas = (
  cliente: QueryClient,
  usuarioId: number,
  recetaId: number,
) => {
  void cliente.invalidateQueries({
    queryKey: claveHistorial(usuarioId),
  });

  void cliente.invalidateQueries({
    queryKey: ["mis-recetas", usuarioId],
  });

  void cliente.invalidateQueries({
    queryKey: ["mis-recetas-detalle", usuarioId, recetaId],
    exact: true,
  });
};
