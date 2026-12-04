import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CANAL_AVISOS = "default";

// Mientras la app está abierta también mostramos el aviso del sistema.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface AvisoRevision {
  solicitudId: number;
  estado: string | null;
}

// Laravel envía { tipo: "resultado_revision", solicitud_id, estado } en `data`.
export function leerAvisoRevision(data: unknown): AvisoRevision | null {
  if (typeof data !== "object" || data === null) return null;
  const { tipo, solicitud_id: bruto, estado } = data as Record<string, unknown>;
  const id =
    typeof bruto === "number"
      ? bruto
      : typeof bruto === "string" && /^[1-9]\d*$/.test(bruto)
        ? Number(bruto)
        : NaN;
  if (tipo !== "resultado_revision" || !Number.isSafeInteger(id) || id <= 0) {
    return null;
  }
  return { solicitudId: id, estado: typeof estado === "string" ? estado : null };
}

// Devuelve el ExpoPushToken, o null si no hay permiso o falta el projectId.
// Con pedirPermiso = false nunca muestra el diálogo del sistema.
export async function obtenerExpoPushToken(
  pedirPermiso: boolean,
): Promise<string | null> {
    if (Platform.OS === "android") {
    // En Android 13+ el permiso solo se pide si ya existe un canal.
    await Notifications.setNotificationChannelAsync(CANAL_AVISOS, {
      name: "Revisión de recetas",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }


  let permisos = await Notifications.getPermissionsAsync();
  if (!permisos.granted && pedirPermiso && permisos.canAskAgain) {
    permisos = await Notifications.requestPermissionsAsync();
  }
  if (!permisos.granted) return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) {
    if (__DEV__) {
      console.warn("Notificaciones: falta extra.eas.projectId en app.json.");
    }
    return null;
  }

  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}