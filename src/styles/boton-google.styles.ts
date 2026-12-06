import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  contenedor: {
    width: "85%",
    alignSelf: "center",
    marginTop: 16,
  },
  boton: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#747775",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  logo: {
    width: 20,
    height: 20,
  },
  texto: {
    color: "#1F1F1F",
    fontSize: 14,
    fontWeight: "500",
    flexShrink: 1,
    textAlign: "center",
  },
  presionado: {
    backgroundColor: "#F2F2F2",
  },
  deshabilitado: {
    opacity: 0.6,
  },
});
