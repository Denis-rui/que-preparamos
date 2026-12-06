import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: "#FFFBF0",
  },
  contenido: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  tarjeta: {
    width: "100%",
    maxWidth: 420,
    padding: 24,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EADBC3",
    alignItems: "center",
  },
  icono: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#F8F0E2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  titulo: {
    color: "#552414",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  mensaje: {
    color: "#66584B",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
  acciones: {
    width: "100%",
    gap: 12,
    marginTop: 24,
  },
});
