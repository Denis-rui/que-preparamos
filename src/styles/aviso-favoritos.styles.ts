import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  fondo: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "rgba(32,26,19,0.45)" },
  modal: { width: "100%", maxWidth: 420, maxHeight: "100%", borderRadius: 24, backgroundColor: "#FFFBF0", overflow: "hidden" },
  scroll: { flexGrow: 0 },
  contenido: { padding: 24 },
  cerrar: { position: "absolute", top: 14, right: 14 },
  icono: { width: 64, height: 64, alignSelf: "center", alignItems: "center", justifyContent: "center", backgroundColor: "#FBEEDC", borderRadius: 32, marginTop: 12, marginBottom: 16 },
  titulo: { fontFamily: "Inter_800ExtraBold", fontSize: 20, lineHeight: 26, color: "#552414", textAlign: "center", marginBottom: 12 },
  mensaje: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 22, color: "#756B64", textAlign: "center", marginBottom: 24 },
});
