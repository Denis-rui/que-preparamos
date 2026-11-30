import { AuthError, iniciarSesion, iniciarSesionGoogle } from "@/api/auth";
import type { DatosLogin, RespuestaLogin } from "@/types/auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

// El token es secreto y se guarda en SecureStore.
import { guardarToken, obtenerToken, recordarPerfil } from "@/storage/token";
import { CLAVE_SESION } from "@/config/cliente-query";
import { Perfil } from "@/types/perfil";

export type LoginCredentials = Pick<DatosLogin, "email" | "password">;

export function useLogin(cuentaGuardada = false) {
  const [error, setError] = useState<string | null>(null);
  const [credencialesRechazadas, setCredencialesRechazadas] = useState(false);
  const clienteQuery = useQueryClient();

  async function guardarSesion(respuesta: RespuestaLogin) {
    if (typeof respuesta.token !== "string" || !respuesta.token.trim()) {
      throw new Error("No se recibió un token válido.");
    }
    const usuario = respuesta.usuario;
    if (
      !usuario ||
      !Number.isSafeInteger(usuario.id) ||
      usuario.id <= 0 ||
      typeof usuario.name !== "string" ||
      typeof usuario.email !== "string" ||
      usuario.activo !== true
    ) {
      throw new Error("El servidor no devolvió una cuenta válida.");
    }

    await guardarToken(respuesta.token);
    await recordarPerfil(usuario, respuesta.token);
    if ((await obtenerToken()) !== respuesta.token) {
      throw new Error("La sesión cambió. Inténtalo nuevamente.");
    }
    clienteQuery.setQueryData<Perfil | null>(CLAVE_SESION, usuario);
    return respuesta;
  }

  async function ejecutarLogin({ email, password }: LoginCredentials) {
    setError(null);
    setCredencialesRechazadas(false);

    try {
      if (!email.trim() || !password) {
        throw new Error(
          cuentaGuardada
            ? "Ingresa tu contraseña."
            : "Ingresa tu correo y contraseña.",
        );
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new Error("Ingresa un correo electrónico válido.");
      }

      //el backend verifica las credenciales y devuelve el token

      const respuesta = await iniciarSesion({
        email: email.trim(),
        password,
      });

      return await guardarSesion(respuesta);
    } catch (err: unknown) {
      const mensaje = err instanceof Error ? err.message : "";

      const accesoRechazado = err instanceof AuthError && err.status === 401;

      setCredencialesRechazadas(accesoRechazado);

      const esErrorDeConexion =
        /fetch failed|failed to fetch|network request failed|NoRouteToHostException/i.test(
          mensaje,
        );

      setError(
        accesoRechazado
          ? cuentaGuardada
            ? "Credenciales incorrectas. Verifica tu contraseña."
            : "Revisa tu correo y contraseña. Si aún no tienes una cuenta, selecciona «Crear cuenta»."
          : esErrorDeConexion
            ? "No pudimos conectar con el servidor. Inténtalo nuevamente."
            : mensaje || "No pudimos iniciar sesión.",
      );

      throw err;
    }
  }

  const consulta = useMutation({
    mutationFn: ejecutarLogin,
    retry: false,
    networkMode: "always",
    // No conservamos las credenciales ni la respuesta de acceso en la caché.
    gcTime: 0,
  });

  async function submit(credenciales: LoginCredentials) {
    try {
      return await consulta.mutateAsync(credenciales);
    } finally {
      consulta.reset();
    }
  }

  async function submitGoogle(idToken: string) {
    return guardarSesion(await iniciarSesionGoogle(idToken));
  }

  function resetError() {
    setError(null);
    setCredencialesRechazadas(false);
  }

  return {
    submit,
    submitGoogle,
    loading: consulta.isPending,
    error,
    resetError,
    credencialesRechazadas,
  };
}
