import { CategoriasInicio } from "@/components/categoriasInicio";
import { LogoQuePreparamos } from "@/components/LogoQuePreparamos";
import { RecetasAleatorias } from "@/components/RecetasAleatorias";

import { useCategorias } from "@/hooks/useCategorias";
import { useConexion } from "@/hooks/useConexion";
import { router } from "expo-router";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const { sinConexion } = useConexion();
  const {
    categorias,
    loading,
    enEspera,
    vacio,
    error,
    errorActualizacion,
    actualizando,
    actualizar,
  } = useCategorias();

  const explorarCategorias = (CategoriasId: number) => {
    router.navigate({
      pathname: "/(tabs)/explorar",
      params: { categoriaId: CategoriasId.toString() },
    });
  };

  const aviso = sinConexion
    ? "No pudimos comunicarnos con el servidor. Revisa tu conexión."
    : error ?? errorActualizacion;

  const cabeceraCategorias = (
    <View>
      <LogoQuePreparamos />
      {loading && (
        <ActivityIndicator
          size="large"
          color="#3E2723"
          style={{ marginTop: 30 }}
        />
      )}
      {categorias.length > 0 && (
        <CategoriasInicio
          categorias={categorias}
          seleccionarCategoria={explorarCategorias}
        />
      )}
      {aviso && (
        <View>
          <Text style={styles.errorText} accessibilityLiveRegion="polite">
            {aviso}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={loading || actualizando}
            onPress={() => {
              actualizar();
            }}
          >
            <Text style={styles.accion}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}
      {vacio && !loading && !enEspera && !error && (
        <Text style={styles.errorText}>No hay categorías disponibles</Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <RecetasAleatorias ComponenteCabecera={cabeceraCategorias} avisoSinConexionVisible={sinConexion} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Para que la vista ocupe toda la pantalla
    backgroundColor: "#FFFCF2",
  },
  errorText: {
    color: "red",
    textAlign: "center",
    marginTop: 20,
  },
  accion: {
    color: "#4CAF50",
    textAlign: "center",
    marginVertical: 12,
  },
});
