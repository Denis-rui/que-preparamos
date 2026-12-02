import { TemaFormulario } from "@/constants/theme";
import {
  ESTADOS_SOLICITUD,
  TIPOS_SOLICITUD,
  type SolicitudResumen,
} from "@/types/misSolicitudes.type";
import { StyleSheet, Text, View } from "react-native";

export default function ResumenSolicitud({
  solicitud,
}: {
  solicitud: SolicitudResumen;
}) {
  const { tipo, estado, creada, motivoRechazo } = solicitud;

  return (
    <View style={s.resumen}>
      <Text style={s.tipo}>{TIPOS_SOLICITUD[tipo]}</Text>
      <Text accessibilityLiveRegion="polite" style={[s.estado, s[estado]]}>
        {ESTADOS_SOLICITUD[estado]}
      </Text>
      {creada && Number.isFinite(creada.getTime()) && (
        <Text style={s.fecha}>Enviada el {creada.toLocaleDateString("es-PE")}</Text>
      )}
      {estado === "rechazada" && motivoRechazo && (
        <View style={s.motivo}>
          <Text style={s.tituloMotivo}>Motivo del rechazo</Text>
          <Text selectable style={s.textoMotivo}>
            {motivoRechazo}
          </Text>
        </View>
      )}
    </View>
  );
}

const { colores, fuente, fuenteEtiqueta } = TemaFormulario;
const s = StyleSheet.create({
  resumen: { alignItems: "flex-start", gap: 6 },
  tipo: { color: colores.texto, fontFamily: fuenteEtiqueta, fontSize: 15 },
  estado: {
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    fontFamily: fuenteEtiqueta,
    fontSize: 13,
  },
  pendiente: { backgroundColor: "#FFE8A3", color: "#744900" },
  aprobada: { backgroundColor: "#DDF3D0", color: "#226423" },
  rechazada: { backgroundColor: "#FBE1DF", color: colores.error },
  cancelada: { backgroundColor: colores.deshabilitado, color: colores.secundario },
  fecha: { color: colores.secundario, fontFamily: fuente, fontSize: 13 },
  motivo: { gap: 4, marginTop: 4 },
  tituloMotivo: { color: colores.error, fontFamily: fuenteEtiqueta },
  textoMotivo: { color: colores.texto, fontFamily: fuente, lineHeight: 20 },
});
