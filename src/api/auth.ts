import type {
  DatosLogin,
  DatosRegistro,
  RespuestaLogin,
  RespuestaRegistro,
  SolicitudRegistro,
} from "@/types/auth";

import { obtenerMensajeError } from "@/utils/mensajeError";
import axios from "axios";
import { quePreparamos } from "./cliente";

// Conservamos el código HTTP para distinguir credenciales rechazadas de otros fallos.
export class AuthError extends Error {
  constructor(
    message: string,
    public status: number,
    public codigo?: string,
    public retryAfter = 0,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function lanzarErrorAuth(error: unknown, mensaje: string): never {
  if (axios.isCancel(error) || error instanceof AuthError) throw error;

  const respuesta = axios.isAxiosError<{ codigo?: string; retry_after?: number }>(error)
    ? error.response
    : undefined;
  const espera = Number(respuesta?.data?.retry_after ?? respuesta?.headers["retry-after"]);

  throw new AuthError(
    obtenerMensajeError(error) || mensaje,
    respuesta?.status ?? 0,
    respuesta?.data?.codigo,
    Number.isFinite(espera) && espera > 0 ? espera : 0,
  );
}

async function solicitarCodigoRegistro(
  ruta: "/auth/registro" | "/auth/registro/reenviar",
  datos: DatosRegistro | { solicitud_id: string },
): Promise<SolicitudRegistro> {
  try {
    const { data, status } = await quePreparamos.post<SolicitudRegistro>(ruta, datos);

    if (
      status !== 202 ||
      typeof data?.solicitud_id !== "string" ||
      !data.solicitud_id ||
      ![data.codigo_expira_en, data.solicitud_expira_en, data.reenviar_en]
        .every((fecha) => typeof fecha === "string" && Number.isFinite(Date.parse(fecha)))
    ) {
      throw new AuthError("El servidor no devolvió una solicitud de registro válida.", status);
    }

    return data;
  } catch (error: unknown) {
    lanzarErrorAuth(error, "No pudimos solicitar el código de registro.");
  }
}

export function iniciarRegistro(datos: DatosRegistro): Promise<SolicitudRegistro> {
  return solicitarCodigoRegistro("/auth/registro", datos);
}

export function reenviarCodigoRegistro(solicitudId: string): Promise<SolicitudRegistro> {
  return solicitarCodigoRegistro("/auth/registro/reenviar", { solicitud_id: solicitudId });
}

export async function verificarCodigoRegistro(
  solicitudId: string,
  codigo: string,
): Promise<RespuestaRegistro> {
  try {
    const { data, status } = await quePreparamos.post<RespuestaRegistro>(
      "/auth/registro/verificar",
      { solicitud_id: solicitudId, codigo },
    );

    if (status !== 201 || !data?.usuario?.id) {
      throw new AuthError("El servidor no confirmó la creación de tu cuenta.", status);
    }

    return data;
  } catch (error: unknown) {
    lanzarErrorAuth(error, "No pudimos verificar el código de registro.");
  }
}

export async function iniciarSesionGoogle(idToken: string): Promise<RespuestaLogin> {
  try {
    const { data } = await quePreparamos.post<RespuestaLogin>(
      "/auth/google",
      { id_token: idToken },
    );
    return data;
  } catch (error) {
    lanzarErrorAuth(error, "No pudimos iniciar sesión con Google.");
  }
}

export async function vincularCuentaGoogle(idToken: string, password: string): Promise<RespuestaRegistro> {
  try {
    const { data } = await quePreparamos.post<RespuestaRegistro>(
      "/perfil/google",
      { id_token: idToken, current_password: password },
      { autenticar: true },
    );
    return data;
  } catch (error) {
    lanzarErrorAuth(error, "No pudimos vincular tu cuenta de Google.");
  }
}

export async function iniciarSesion(
  datosUsuario: DatosLogin,
): Promise<RespuestaLogin> {
  try {
    const respuesta = await quePreparamos.post<RespuestaLogin>(
      "/auth/login",
      datosUsuario,
      {
        headers: {
          // indicamos al servidor que le estamos enviando un JSON
          "Content-Type": "application/json",
          // indicamos al servidor que esperamos recibir un JSON en la respuesta
          Accept: "application/json",
        },
      },
    );
    // Axios convierte la respuesta a JSON y devolvemos los datos.
    const json = respuesta.data;
    return json;
  } catch (error: unknown) {
    // si la respuesta no es correcta, lanza un error

    if (axios.isCancel(error)) throw error;
    throw new AuthError(
      obtenerMensajeError(error) || "Error al iniciar sesión",
      axios.isAxiosError(error) ? (error.response?.status ?? 0) : 0,
    );
  }
}
