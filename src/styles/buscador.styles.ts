import { TemaFormulario } from "@/constants/theme";
import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  contenedor: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  amplio: {
    backgroundColor: TemaFormulario.colores.campoResaltado,
    borderRadius: 24,
    paddingVertical: 11,
    gap: 8,
  },
  input: { flex: 1, minWidth: 0, fontSize: 12, color: "#333", padding: 0, minHeight: 24 },
  inputAmplio: { fontFamily: "Inter_400Regular", color: "#454545" },
  limpiar: { width: 24, minHeight: 24, alignItems: "center", justifyContent: "center" },
});
