import { actualizarMiRecetaApi } from "@/api/mis-recetas";
import { CLAVE_SESION } from "@/config/cliente-query";
import { Mapper } from "@/mappers/mis-recetas.mapper";
import { DatosFormularioReceta } from "@/types/formularioRecetas";
import { Perfil } from "@/types/perfil";
import { Data } from "@/types/responses/detalleMisRecetas.response";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { validarReceta } from "@/utils/validarReceta";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError, isAxiosError } from "axios";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import useCamposRecetas from "./useCamposRecetas";
import { useConexion } from "./useConexion";

const useEditarMiReceta = (
  usuarioId: number,
  inicial: Data,
  obtenerVigente: () => Promise<Data>,
  alGuardar: () => void,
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
  const editable = base.visibilidad === "privada" && !base.solicitud_pendiente;
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const cuentaVigente = () =>
    montado.current &&
    cliente.getQueryData<Perfil | null>(CLAVE_SESION)?.id === usuarioId;

  const mutacion = useMutation({
    mutationFn: (datos: DatosFormularioReceta) =>
      actualizarMiRecetaApi(base.id, base.version, datos, () => {
        if (!cuentaVigente()) {
          throw new AxiosError("La sesión cambió.", "SESION_CAMBIADA");
        }
      }),
    retry: false,
    networkMode: "always",
    onSuccess: () => {
      void cliente.invalidateQueries({
        queryKey: ["mis-recetas-detalle", usuarioId, base.id],
        exact: true,
      });

      void cliente.invalidateQueries({
        queryKey: ["mis-recetas", usuarioId],
      });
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
      await mutacion.mutateAsync(campos.datos);
      if (cuentaVigente()) alGuardar();
    } catch (error) {
      if (!cuentaVigente()) return;
      if (isAxiosError(error) && error.response?.status === 409) {
        // Se conserva lo escrito y se bloquea el guardado con la versión vieja.
        setConflicto(true);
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
