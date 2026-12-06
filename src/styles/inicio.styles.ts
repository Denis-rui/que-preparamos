import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFCF2" },
  carga: { marginTop: 30 },
  aviso: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EADBC3",
    backgroundColor: "#F8F0E2",
    gap: 8,
  },
  filaAviso: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  textosAviso: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  tituloAviso: {
    fontSize: 15,
    fontWeight: "600",
    color: "#552414",
  },
  mensajeAviso: {
    fontSize: 14,
    lineHeight: 21,
    color: "#66584B",
  },
  reintentar: {
    alignSelf: "flex-end",
    minHeight: 44,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  textoReintentar: {
    fontSize: 14,
    fontWeight: "600",
    color: "#B63C00",
  },
  presionado: {
    opacity: 0.75,
  },
  deshabilitado: {
    opacity: 0.6,
  },
  vacio: {
    margin: 20,
    color: "#66584B",
    textAlign: "center",
  },
});
