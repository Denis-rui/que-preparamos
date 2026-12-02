import MisSolicitudes from "@/components/mis-recetas/MisSolicitudes";
import PantallaSolicitudes from "@/components/mis-recetas/PantallaSolicitudes";

export default function HistorialSolicitudes() {
  return (
    <PantallaSolicitudes
      titulo="Mis solicitudes"
      rutaAnterior="/mis-recetas"
      volverA="/mis-solicitudes"
    >
      {(usuarioId) => <MisSolicitudes usuarioId={usuarioId} />}
    </PantallaSolicitudes>
  );
}
