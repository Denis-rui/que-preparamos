import { quePreparamos } from "./cliente";


// Registra o actualiza el token de Expo del celular para la sesión indicada.
// Responde 204; 422 si el token no es válido.
export async function registrarDispositivoPush(
    expoPushToken: string,
    tokenEsperado: string,
): Promise<void> {
    await quePreparamos.put(
        "notificaciones/dispositivo",
        {expo_push_token: expoPushToken},
        {
            autenticar: true,
            tokenEsperado,
            // Es un registro en segundo plano: no debe mandar al login por sí solo.
            redirigirExpiracion: false,
        },
    );
}