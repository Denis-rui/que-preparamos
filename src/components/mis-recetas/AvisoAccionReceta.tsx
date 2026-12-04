import { TemaFormulario } from "@/constants/theme";
import type { AvisoOperacionReceta } from "@/hooks/useAvisoOperacionReceta";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function AvisoAccionReceta({
  aviso,
  onCerrar,
}: {
  aviso: AvisoOperacionReceta | null;
  onCerrar: () => void;
}) {
  if (!aviso) return null;
  const esError = aviso.tipo === "error";

  return (
    <View style={[estilos.aviso, esError && estilos.avisoError]}>
      <Text
        accessibilityLiveRegion="polite"
        accessibilityRole={esError ? "alert" : undefined}
        style={[estilos.mensaje, esError && estilos.mensajeError]}
      >
        {aviso.mensaje}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar aviso"
        onPress={onCerrar}
        style={estilos.botonCerrar}
      >
        <Ionicons name="close" size={20} color={colores.texto} />
      </Pressable>
    </View>
  );
}

const { colores, fuente } = TemaFormulario;
const estilos = StyleSheet.create({
  aviso: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.campo,
  },
  avisoError: { borderColor: colores.error },
  mensaje: {
    flex: 1,
    paddingVertical: 8,
    fontFamily: fuente,
    fontSize: 14,
    lineHeight: 20,
    color: colores.texto,
  },
  mensajeError: { color: colores.error },
  botonCerrar: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
