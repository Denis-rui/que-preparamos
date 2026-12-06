import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  centro: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  contenedorSeccion: {
    flex: 1,
    marginTop: 20,
  },
  cabeceraSeccion: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    paddingHorizontal: 20,
  },
  tituloSeccion: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#4A2B12",
  },
  verTodo: {
    color: "#4CAF50",
    fontWeight: "bold",
  },
  filaCuadricula: {
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
});
