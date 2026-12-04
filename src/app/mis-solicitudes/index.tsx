import MisSolicitudes from "@/components/mis-recetas/MisSolicitudes";
import PantallaRecetasCuenta from "@/components/mis-recetas/PantallaRecetasCuenta";

export default function HistorialSolicitudes() {
  return (
    <PantallaRecetasCuenta
      titulo="Mis solicitudes"
      rutaAnterior="/mis-recetas"
      volverA="/mis-solicitudes"
    >
      {(usuarioId) => <MisSolicitudes usuarioId={usuarioId} />}
    </PantallaRecetasCuenta>
  );
}
