import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

import { getNetworkStateAsync } from "expo-network";

const clientIdWeb = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? "";
const clientIdIos = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ?? "";
const esClienteGoogle = (id: string) =>
  id.endsWith(".apps.googleusercontent.com");

export const googleDisponible =
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  esClienteGoogle(clientIdWeb) &&
  (Platform.OS === "android" ||
    (Platform.OS === "ios" && esClienteGoogle(clientIdIos)));

export async function obtenerIdTokenGoogle(): Promise<string | null> {
  if (!googleDisponible) {
    throw new Error(
      "El acceso con Google no está disponible en esta compilación.",
    );
  }

  const {
    GoogleOneTapSignIn,
    isCancelledResponse,
    isErrorWithCode,
    isSuccessResponse,
    statusCodes,
  } = await import("react-native-nitro-google-signin");
  GoogleOneTapSignIn.configure({
    webClientId: clientIdWeb,
    iosClientId: clientIdIos || undefined,
  });

  try {
    if (Platform.OS === "android") await GoogleOneTapSignIn.checkPlayServices();

    const respuesta = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (isCancelledResponse(respuesta)) return null;
    if (isSuccessResponse(respuesta) && respuesta.data.idToken) {
      return respuesta.data.idToken;
    }
    throw new Error(
      "Google no devolvió una credencial. Vuelve a seleccionar tu cuenta.",
    );
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return null;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error(
          "Actualiza los Servicios de Google Play para continuar.",
        );
      }
      if (error.code === statusCodes.DEVELOPER_ERROR) {
        throw new Error(
          "El acceso con Google no está configurado para esta compilación.",
        );
      }
    }

    const red = await getNetworkStateAsync().catch(() => null);

    if (red?.isConnected === false || red?.isInternetReachable === false) {
      throw new Error(
        "No pudimos conectar con Google. Revisa tu conexión e inténtalo nuevamente.",
      );
    }

    throw new Error(
      "No pudimos completar el acceso con Google. Inténtalo nuevamente.",
    );
  }
}
