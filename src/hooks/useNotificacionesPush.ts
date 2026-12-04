import { registrarDispositivoPush } from "@/api/notificaciones";
import { arranque } from "@/config/arranque";
import { CLAVE_SESION } from "@/config/cliente-query";
import { obtenerToken } from "@/storage/token";
import {
    leerAvisoRevision,
    obtenerExpoPushToken,
    type AvisoRevision,
} from "@/utils/notificacionesPush";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

const RENOVAR_REGISTRO_MS = 60 * 60 * 1000;

// Una decisión cambia las solicitudes, mis recetas y, si se aprobó, el catálogo.
function refrescarPorAviso(cliente: QueryClient, aviso: AvisoRevision) {
  for (const clave of [
    "mis-solicitudes",
    "mis-solicitudes-detalle",
    "mis-recetas",
    "mis-recetas-detalle",
  ]) {
    void cliente.invalidateQueries({ queryKey: [clave] });
  }
  if (aviso.estado === "aprobada") {
    void cliente.invalidateQueries({
      queryKey: ["recetas"],
      predicate: ({ queryKey: [, tipo] }) =>
        tipo === "listado" || tipo === "aleatorias" || tipo === "detalle",
    });
  }
}

export function useNotificacionesPush() {
  const cliente = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const ultimoRegistro = useRef(0);

  // Sesión vigente: cambia al iniciar o cerrar sesión.
  useEffect(() => {
    let activo = true;
    const leer = () => {
      obtenerToken()
        .then((valor) => activo && setToken(valor))
        .catch(() => activo && setToken(null));
    };
    leer();
    const cache = cliente.getQueryCache().subscribe((evento) => {
      if (evento.query.queryKey[0] === CLAVE_SESION[0]) leer();
    });
    return () => {
      activo = false;
      cache();
    };
  }, [cliente]);

  // Registro del dispositivo: al tener sesión y, luego, al volver a la app cada cierto tiempo.
  useEffect(() => {
    if (!token) {
      ultimoRegistro.current = 0;
      return;
    }
    let activo = true;

    async function registrar(pedirPermiso: boolean) {
      try {
        const expoToken = await obtenerExpoPushToken(pedirPermiso);
        if (!expoToken || !activo) return;
        await registrarDispositivoPush(expoToken, token!);
        ultimoRegistro.current = Date.now();
      } catch (error) {
        // Sin permiso, sin conexión o en Expo Go: Mis solicitudes sigue mostrando la decisión.
        if (__DEV__) console.warn("Notificaciones: no se registró el dispositivo.", error);
      }
    }

    void registrar(true);
    const suscripcion = AppState.addEventListener("change", (estado) => {
      if (
        estado === "active" &&
        Date.now() - ultimoRegistro.current > RENOVAR_REGISTRO_MS
      ) {
        void registrar(false);
      }
    });
    return () => {
      activo = false;
      suscripcion.remove();
    };
  }, [token]);

  // Aviso recibido con la app abierta: actualizamos las pantallas afectadas.
  useEffect(() => {
    const suscripcion = Notifications.addNotificationReceivedListener(
      ({ request }) => {
        const aviso = leerAvisoRevision(request.content.data);
        if (aviso) refrescarPorAviso(cliente, aviso);
      },
    );
    return () => suscripcion.remove();
  }, [cliente]);

  // Toque en el aviso (app abierta, en segundo plano o cerrada): abre la solicitud.
  const respuesta = Notifications.useLastNotificationResponse();
  useEffect(() => {
        if (
            !respuesta ||
            respuesta.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER
        ) {
        return;
        }
        const aviso = leerAvisoRevision(respuesta.notification.request.content.data);
        Notifications.clearLastNotificationResponse();
        
        if (!aviso) return;
        const destino = `/mis-solicitudes/${aviso.solicitudId}` as const;
        if (arranque.restaurando) arranque.destinoAviso = destino;
        else router.push(destino);
  }, [respuesta]);
}