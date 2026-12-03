import { TemaFormulario } from "@/constants/theme";
import {
  ESTADOS_SOLICITUD,
  TIPOS_SOLICITUD,
  type SolicitudResumen,
} from "@/types/misSolicitudes.type";
import { StyleSheet, Text, View } from "react-native";

export default function ResumenSolicitud({
  solicitud,
  enTarjeta = false,
}: {
  solicitud: SolicitudResumen;
  enTarjeta?: boolean;
}) {
  const { tipo, estado, creada, motivoRechazo } = solicitud;
  const fecha =
    creada && Number.isFinite(creada.getTime())
      ? creada.toLocaleDateString("es-PE", {
          day: "numeric",
          month: "short",
          year:
            !enTarjeta || creada.getFullYear() !== new Date().getFullYear()
              ? "numeric"
              : undefined,
        })
      : null;

  return (
    <View style={s.resumen}>
      <View style={s.fila}>
        {enTarjeta ? (
          <Text style={s.fecha}>
            {TIPOS_SOLICITUD[tipo]}
            {fecha ? ` · ${fecha}` : ""}
          </Text>
        ) : (
          <View style={s.datos}>
            <Text style={s.tipo}>{TIPOS_SOLICITUD[tipo]}</Text>
            {fecha && <Text style={s.fecha}>{fecha}</Text>}
          </View>
        )}
        <View style={[s.etiqueta, s[estado]]}>
          <Text
            accessibilityLiveRegion="polite"
            style={[s.estado, s[`${estado}Texto`]]}
          >
            {ESTADOS_SOLICITUD[estado]}
          </Text>
        </View>
      </View>
      {estado === "rechazada" && motivoRechazo &&
        (enTarjeta ? (
          <Text numberOfLines={1} style={s.fecha}>
            Motivo: {motivoRechazo}
          </Text>
        ) : (
          <View style={s.motivo}>
            <Text style={s.tituloMotivo}>Motivo del rechazo</Text>
            <Text selectable style={s.textoMotivo}>
              {motivoRechazo}
            </Text>
          </View>
        ))}
    </View>
  );
}

const { colores, fuente, fuenteEtiqueta } = TemaFormulario;
const s = StyleSheet.create({
  resumen: { gap: 6 },
  fila: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 8,
    rowGap: 6,
  },
  datos: { flexShrink: 1, gap: 3 },
  tipo: { color: colores.texto, fontFamily: fuenteEtiqueta, fontSize: 15 },
  etiqueta: {
    marginStart: "auto",
    maxWidth: "100%",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  estado: { fontFamily: fuenteEtiqueta, fontSize: 13 },
  pendiente: { backgroundColor: "#FFE8A3" },
  aprobada: { backgroundColor: "#DDF3D0" },
  rechazada: { backgroundColor: "#FBE1DF" },
  cancelada: { backgroundColor: colores.deshabilitado },
  pendienteTexto: { color: "#744900" },
  aprobadaTexto: { color: "#226423" },
  rechazadaTexto: { color: colores.error },
  canceladaTexto: { color: colores.secundario },
  fecha: {
    flexShrink: 1,
    color: colores.secundario,
    fontFamily: fuente,
    fontSize: 13,
  },
  motivo: { gap: 4, marginTop: 4 },
  tituloMotivo: { color: colores.error, fontFamily: fuenteEtiqueta },
  textoMotivo: { color: colores.texto, fontFamily: fuente, lineHeight: 20 },
});
