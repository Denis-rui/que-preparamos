import { prepararContenidoReceta } from "@/api/contenidoReceta";
import {
  enviarCorreccionApi,
  subirImagenCorreccion,
  type PeticionCorreccion,
} from "@/api/corregirReceta";
import { actualizarMiRecetaApi } from "@/api/mis-recetas";
import { CLAVE_SESION } from "@/config/cliente-query";
import { Mapper } from "@/mappers/mis-recetas.mapper";
import { DatosFormularioReceta } from "@/types/formularioRecetas";
import type { SolicitudResumen } from "@/types/misSolicitudes.type";
import { Perfil } from "@/types/perfil";
import { Data } from "@/types/responses/detalleMisRecetas.response";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { validarReceta } from "@/utils/validarReceta";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, isAxiosError } from "axios";
import { randomUUID } from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import useCamposRecetas from "./useCamposRecetas";
import { esFalloDeConexion, useConexion } from "./useConexion";

export type ModoEdicionReceta = "privada" | "correccion";

interface IntentoCorreccion {
  firma: string;
  propuesta: PeticionCorreccion;
}

const useEditarMiReceta = (
  usuarioId: number,
  inicial: Data,
  obtenerVigente: () => Promise<Data>,
  alGuardar: (solicitud: SolicitudResumen | null) => void,
  modo: ModoEdicionReceta,
) => {
  const cliente = useQueryClient();
  const { sinConexion } = useConexion();
  const [base, setBase] = useState(inicial);
  const campos = useCamposRecetas(() => Mapper.detalleAFormulario(inicial));

  const [error, setError] = useState<string | null>(null);
  const [conflicto, setConflicto] = useState(false);
  const [recargando, setRecargando] = useState(false);

  const bloqueo = useRef(false);
  const montado = useRef(true);
  const intentoCorreccion = useRef<IntentoCorreccion | null>(null);
  const visibilidadRequerida = modo === "correccion" ? "publicada" : "privada";
  const editable =
    base.visibilidad === visibilidadRequerida && !base.solicitud_pendiente;
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const cuentaVigente = () =>
    montado.current &&
    cliente.getQueryData<Perfil | null>(CLAVE_SESION)?.id === usuarioId;

  function comprobarCuenta() {
    if (!cuentaVigente()) {
      throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
    }
  }

  async function enviarPropuesta(datos: DatosFormularioReceta) {
    const contenido = prepararContenidoReceta(datos);
    const firma = JSON.stringify([base.version, contenido, datos.imagen?.uri]);
    let intento = intentoCorreccion.current;
    if (!intento || intento.firma !== firma) {
      intento = {
        firma,
        propuesta: {
          clave_idempotencia: randomUUID(),
          version_base: base.version,
          contenido,
        },
      };
      intentoCorreccion.current = intento;
    }

    // El reintento conserva también la referencia para que el cuerpo sea idéntico.
    if (datos.imagen && !intento.propuesta.contenido.imagen) {
      intento.propuesta.contenido.imagen = await subirImagenCorreccion(
        base.id,
        datos.imagen,
        comprobarCuenta,
      );
    }
    comprobarCuenta();
    const solicitud = await enviarCorreccionApi(base.id, intento.propuesta);
    intentoCorreccion.current = null;
    return solicitud;
  }

  function invalidarMiReceta() {
    void cliente.invalidateQueries({
      queryKey: ["mis-recetas-detalle", usuarioId, base.id],
      exact: true,
    });
    void cliente.invalidateQueries({ queryKey: ["mis-recetas", usuarioId] });
  }

  const mutacion = useMutation({
    mutationFn: async (datos: DatosFormularioReceta) => {
      comprobarCuenta();
      if (modo === "correccion") return enviarPropuesta(datos);

      await actualizarMiRecetaApi(base.id, base.version, datos, comprobarCuenta);
      return null;
    },
    retry: false,
    networkMode: "always",
    onSuccess: (solicitud) => {
      invalidarMiReceta();
      if (solicitud) {
        void cliente.invalidateQueries({
          queryKey: ["mis-solicitudes", usuarioId],
          exact: true,
        });
        if (solicitud.estado === "aprobada") {
          void cliente.invalidateQueries({ queryKey: ["recetas"] });
        }
      }
    },
  });

  async function guardar() {
    if (
      bloqueo.current ||
      !editable ||
      conflicto ||
      sinConexion ||
      campos.imagenSeleccionada
    ) {
      return;
    }
    const problema = campos.ingredienteEnEdicion.seleccionado
      ? "Termina o cancela la edición del ingrediente antes de guardar."
      : validarReceta(campos.datos, {
          ingredientesOriginales: base.ingredientes,
        });

    if (problema) {
      setError(problema);
      return;
    }
    bloqueo.current = true;
    setError(null);
    Keyboard.dismiss();

    try {
      const solicitud = await mutacion.mutateAsync(campos.datos);
      if (cuentaVigente()) alGuardar(solicitud);
    } catch (error) {
      if (!cuentaVigente()) return;
      const respuesta = isAxiosError<{ errors?: Record<string, unknown> }>(error)
        ? error.response
        : undefined;
      const correccionInvalida = modo === "correccion" && respuesta?.status === 422;
      if (correccionInvalida) {
        intentoCorreccion.current = null;
        invalidarMiReceta();
      }
      if (
        (modo === "privada" && respuesta?.status === 409) ||
        (correccionInvalida && respuesta.data?.errors?.version_base)
      ) {
        // El usuario conserva sus cambios hasta que confirme la recarga.
        setConflicto(true);
      } else if (
        modo === "correccion" &&
        (esFalloDeConexion(error) ||
          (respuesta !== undefined && respuesta.status >= 500) ||
          (isAxiosError(error) &&
            (error.code === "NO_DATA" || error.code === "ERR_BAD_RESPONSE")))
      ) {
        setError(
          "No pudimos confirmar el envío. Vuelve a pulsar Enviar corrección para reintentar.",
        );
      } else {
        setError(
          isAxiosError(error) && error.code === "IMAGEN_INVALIDA"
            ? error.message
            : obtenerMensajeError(error),
        );
      }
    } finally {
      bloqueo.current = false;
    }
  }

  async function recargar() {
    if (
      bloqueo.current ||
      !conflicto ||
      sinConexion ||
      campos.imagenSeleccionada
    ) {
      return;
    }

    bloqueo.current = true;
    setRecargando(true);
    setError(null);
    Keyboard.dismiss();

    try {
      const vigente = await obtenerVigente();

      if (!cuentaVigente()) return;

      campos.reemplazarCampos(Mapper.detalleAFormulario(vigente));
      setBase(vigente);
      intentoCorreccion.current = null;
      setConflicto(false);
    } catch (fallo) {
      if (cuentaVigente()) {
        setError(
          obtenerMensajeError(fallo) ?? "No pudimos recargar tu receta.",
        );
      }
    } finally {
      bloqueo.current = false;
      if (montado.current) setRecargando(false);
    }
  }
  return {
    base,
    campos,
    editable,
    error,
    conflicto,
    recargando,
    sinConexion,
    guardando: mutacion.isPending,
    guardar,
    recargar,
  };
};

export default useEditarMiReceta;
