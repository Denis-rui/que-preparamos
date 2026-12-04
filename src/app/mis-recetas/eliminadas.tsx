import MisRecetasEliminadas from "@/components/mis-recetas/MisRecetasEliminadas";
import PantallaRecetasCuenta from "@/components/mis-recetas/PantallaRecetasCuenta";

export default function HistorialEliminaciones() {
  return (
    <PantallaRecetasCuenta
      titulo="Historial de eliminaciones"
      rutaAnterior="/mis-recetas"
      volverA="/mis-recetas/eliminadas"
      mensajeInvitado="Inicia sesión para consultar tus recetas eliminadas."
    >
      {(usuarioId) => <MisRecetasEliminadas usuarioId={usuarioId} />}
    </PantallaRecetasCuenta>
  );
}
