import type { obtenerMisRecetasApi } from "@/api/mis-recetas";
import { publicarReceta, type EstadoPublicacion } from "@/api/publicarReceta";
import { CLAVE_SESION } from "@/config/cliente-query";
import { obtenerToken } from "@/storage/token";
import type { Perfil } from "@/types/perfil";
import type { Data } from "@/types/responses/detalleMisRecetas.response";
import { obtenerMensajeError } from "@/utils/mensajeError";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  useIsMutating,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { AxiosError, isAxiosError } from "axios";
import { randomUUID } from "expo-crypto";
import type { IniciarAvisoReceta } from "./useAvisoOperacionReceta";
import { esFalloDeConexion, useConexion } from "./useConexion";

type RecetaParaPublicar = Pick<Data, "id" | "version"> & {
  visibilidad: string;
  solicitud_pendiente: object | null;
};
type PaginaMisRecetas = Awaited<ReturnType<typeof obtenerMisRecetasApi>>;

const mensajes: Record<EstadoPublicacion, string> = {
  pendiente: "Solicitud de publicación enviada a revisión.",
  publicada: "Publicada. Tu receta ya está disponible en el catálogo.",
  aprobada: "La solicitud de publicación ya fue aprobada.",
  rechazada:
    "La solicitud fue rechazada. Consulta el motivo en Mis solicitudes.",
  cancelada: "La solicitud anterior fue cancelada. Puedes volver a publicar.",
};

export default function usePublicarMiReceta(
  usuarioId: number,
  iniciarAviso: IniciarAvisoReceta,
) {
  const cliente = useQueryClient();
  const { sinConexion } = useConexion();
  const claveMutacion = ["publicar-mi-receta", usuarioId] as const;
  const claveListado = ["mis-recetas", usuarioId] as const;
  const claveDetalle = (id: number) =>
    ["mis-recetas-detalle", usuarioId, id] as const;
  const publicando =
    useIsMutating({ mutationKey: claveMutacion, exact: true }) > 0;
  const cuentaVigente = () =>
    cliente.getQueryData<Perfil | null>(CLAVE_SESION)?.id === usuarioId;

  function invalidarRecetas(id: number) {
    void cliente.invalidateQueries({ queryKey: claveListado });
    void cliente.invalidateQueries({ queryKey: claveDetalle(id), exact: true });
    void cliente.invalidateQueries({
      queryKey: ["mis-solicitudes", usuarioId],
    });
  }

  const mutacion = useMutation({
    mutationKey: claveMutacion,
    networkMode: "always",
    retry: false,
    mutationFn: async (receta: RecetaParaPublicar) => {
      const token = await obtenerToken();
      if (!token || !cuentaVigente()) {
        throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
      }

      const almacenamiento = `publicacion-receta:v1:${usuarioId}:${receta.id}`;
      const clave = await reservarClave(almacenamiento, receta.version);
      if ((await obtenerToken()) !== token || !cuentaVigente()) {
        throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
      }

      // Si se pierde la respuesta, AsyncStorage conserva la clave para el reintento.
      try {
        const resultado = await publicarReceta(receta.id, clave);
        await AsyncStorage.removeItem(almacenamiento).catch(() => undefined);
        return resultado;
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 422) {
          await AsyncStorage.removeItem(almacenamiento).catch(() => undefined);
        }
        throw error;
      }
    },
    onSuccess: async (resultado, receta) => {
      if (!cuentaVigente()) return;

      if (
        resultado.estado === "pendiente" ||
        resultado.estado === "publicada"
      ) {
        // Evita que una lectura iniciada antes del POST reponga la tarjeta anterior.
        await Promise.all([
          cliente.cancelQueries({ queryKey: claveListado }),
          cliente.cancelQueries({
            queryKey: claveDetalle(receta.id),
            exact: true,
          }),
        ]);
        if (!cuentaVigente()) return;

        cliente.setQueryData<Data>(claveDetalle(receta.id), (detalle) => {
          if (
            !detalle ||
            detalle.visibilidad !== "privada" ||
            detalle.version > receta.version ||
            detalle.solicitud_pendiente
          ) {
            return detalle;
          }
          if (resultado.estado === "pendiente") {
            return { ...detalle, solicitud_pendiente: resultado.solicitud };
          }
          return {
            ...detalle,
            visibilidad: "publicada",
            version: resultado.receta.version ?? detalle.version,
            publicada_en: resultado.receta.publicada_en ?? detalle.publicada_en,
            updated_at: resultado.receta.updated_at ?? detalle.updated_at,
          };
        });

        cliente.setQueriesData<InfiniteData<PaginaMisRecetas>>(
          { queryKey: [...claveListado, "privadas"] },
          (listado) => {
            if (!listado) return listado;
            const estabaEnListado = listado.pages.some((pagina) =>
              pagina.recetas.some((item) => item.id === receta.id),
            );
            if (!estabaEnListado) return listado;

            if (resultado.estado === "publicada") {
              return {
                ...listado,
                pages: listado.pages.map((pagina) => ({
                  ...pagina,
                  recetas: pagina.recetas.filter(
                    (item) => item.id !== receta.id,
                  ),
                  total: Math.max(0, pagina.total - 1),
                })),
              };
            }

            const solicitud = resultado.solicitud;
            return {
              ...listado,
              pages: listado.pages.map((pagina) => ({
                ...pagina,
                recetas: pagina.recetas.map((item) =>
                  item.id === receta.id &&
                  item.version === receta.version &&
                  !item.solicitud_pendiente
                    ? {
                        ...item,
                        solicitud_pendiente: {
                          id: solicitud.id,
                          tipo: solicitud.tipo,
                          estado: solicitud.estado,
                          solicitudCreada: new Date(
                            solicitud.created_at ?? NaN,
                          ),
                        },
                      }
                    : item,
                ),
              })),
            };
          },
        );
      }

      invalidarRecetas(receta.id);
      if (resultado.estado === "publicada" || resultado.estado === "aprobada") {
        void cliente.invalidateQueries({ queryKey: ["recetas"] });
      }
    },
    onError: (error, receta) => {
      if (
        cuentaVigente() &&
        isAxiosError(error) &&
        error.response?.status === 422
      ) {
        invalidarRecetas(receta.id);
      }
    },
  });

  function publicar(receta: RecetaParaPublicar) {
    if (
      sinConexion ||
      receta.visibilidad !== "privada" ||
      receta.solicitud_pendiente ||
      cliente.isMutating({ mutationKey: claveMutacion, exact: true }) > 0
    ) {
      return;
    }

    const notificar = iniciarAviso();
    mutacion.mutate(receta, {
      onSuccess: ({ estado }) => {
        if (!cuentaVigente()) return;
        notificar({
          tipo:
            estado === "rechazada" || estado === "cancelada"
              ? "informacion"
              : "exito",
          mensaje: mensajes[estado],
        });
      },
      onError: (error) => {
        if (!cuentaVigente()) return;
        notificar({
          tipo: "error",
          mensaje: mensajeFallo(error) ?? "No pudimos publicar la receta.",
        });
      },
    });
  }

  return {
    publicar,
    puedePublicar: !sinConexion && !publicando,
    recetaEnPublicacion: mutacion.isPending ? mutacion.variables.id : undefined,
  };
}

// Reserva una clave de idempotencia para la publicación de la receta. La clave se guarda en AsyncStorage para que pueda reintentarse la misma publicación si se pierde la respuesta del servidor.
async function reservarClave(almacenamiento: string, version: number) {
  const guardada = await AsyncStorage.getItem(almacenamiento);
  const intento: { version?: number; clave?: string } | null = guardada
    ? JSON.parse(guardada)
    : null;
  if (intento?.version === version && typeof intento.clave === "string") {
    return intento.clave;
  }

  const clave = randomUUID();
  await AsyncStorage.setItem(
    almacenamiento,
    JSON.stringify({ version, clave }),
  );
  return clave;
}

function mensajeFallo(error: unknown) {
  const codigo = isAxiosError(error) ? error.response?.status : undefined;
  if (
    esFalloDeConexion(error) ||
    (codigo !== undefined && codigo >= 500) ||
    (isAxiosError(error) &&
      (error.code === "NO_DATA" || error.code === "ERR_BAD_RESPONSE"))
  ) {
    return "No pudimos confirmar la publicación. Pulsa Publicar para volver a intentar el mismo envío.";
  }
  return obtenerMensajeError(error);
}
