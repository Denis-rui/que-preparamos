import { EstadoEdicionReceta } from "@/types/borradorReceta";
import useBorradorReceta from "./useBorradorReceta";
import useCamposRecetas, { crearDatosIniciales } from "./useCamposRecetas";
import useGuardarReceta from "./useGuardarReceta";

const useFormularioCrear = (
  usuarioId: number,
  borradorId?: string,
  alCompletar?: () => void,
) => {
  const campos = useCamposRecetas();
  // FUNCION

  const { publicacionPendiente, restaurarPublicacionPendiente, ...guardado } =
    useGuardarReceta(campos.datos, alGuardar);

  async function restaurarEdicion(
    edicion: EstadoEdicionReceta | null,
  ): Promise<void> {
    await restaurarPublicacionPendiente(edicion?.publicacion ?? null);
    campos.reemplazarCampos(
      edicion?.datos ?? crearDatosIniciales(),
      edicion?.ingrediente,
    );
  }

  const edicionActual: EstadoEdicionReceta = {
    datos: campos.datos,
    ingrediente: campos.ingredienteEnEdicion,
    publicacion: publicacionPendiente,
  };

  const borrador = useBorradorReceta(
    usuarioId,
    edicionActual,
    restaurarEdicion,
    guardado.guardando || campos.imagenSeleccionada,
    borradorId,
  );

  async function alGuardar(): Promise<string | null> {
    const aviso = await borrador.limpiarTrasGuardado(alCompletar);

    campos.reemplazarCampos(crearDatosIniciales());

    return aviso;
  }

  return {
    datos: campos.datos,
    ...guardado,
    bloqueadoBorrador: borrador.bloqueado,
    cargaBorrador: borrador.carga,
    reintentarCargaBorrador: borrador.reintentarCarga,
  };
};

export default useFormularioCrear;
