import type { EstadoEdicionReceta } from "@/types/borradorReceta";
import useBorradorReceta from "./useBorradorReceta";
import useCamposRecetas, { crearDatosIniciales } from "./useCamposRecetas";
import useGuardarReceta from "./useGuardarReceta";

const useFormularioCrear = (
  usuarioId: number,
  borradorId?: string,
  alCompletar?: () => void,
) => {
  // Crear usa el mismo estado de campos que Editar.
  const campos = useCamposRecetas();
  const { publicacionPendiente, restaurarPublicacionPendiente, ...guardado } =
    useGuardarReceta(campos.datos, alGuardar);

  // Al abrir un borrador, recuperamos sus campos y su publicación pendiente.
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

  // Protege el borrador mientras se guarda o está abierto el selector de foto.
  const borrador = useBorradorReceta(
    usuarioId,
    edicionActual,
    restaurarEdicion,
    guardado.guardando || campos.imagenSeleccionada,
    borradorId,
  );

  async function alGuardar(): Promise<string | null> {
    // Limpia el borrador y los campos cuando el servidor confirmó el guardado.
    const aviso = await borrador.limpiarTrasGuardado(alCompletar);
    campos.reemplazarCampos(crearDatosIniciales());
    return aviso;
  }

  return {
    ...campos,
    ...guardado,
    bloqueadoBorrador: borrador.bloqueado,
    cargarBorrador: borrador.carga,
    reintentarCargarBorrador: borrador.reintentarCarga,
  };
};

export default useFormularioCrear;
