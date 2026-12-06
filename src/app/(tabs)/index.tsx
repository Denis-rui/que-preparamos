import { CategoriasInicio } from "@/components/categoriasInicio";
import { LogoQuePreparamos } from "@/components/LogoQuePreparamos";
import { RecetasAleatorias } from "@/components/RecetasAleatorias";
import { useCategorias } from "@/hooks/useCategorias";
import { useConexion } from "@/hooks/useConexion";
import { useRecetasResumen } from "@/hooks/useRecetasResumen";
import { useReintentoConexion } from "@/hooks/useReintentoConexion";
import { styles as s } from "@/styles/inicio.styles";
import { obtenerAvisoInicio } from "@/utils/avisoInicio";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const { sinConexion } = useConexion();
  const categorias = useCategorias();
  const recetas = useRecetasResumen();
  const reintento = useReintentoConexion(sinConexion);
  const actualizando = categorias.actualizando || recetas.actualizando;
  const ocupado =
    categorias.loading ||
    recetas.loading ||
    actualizando ||
    reintento.comprobando;
  const aviso = obtenerAvisoInicio(
    sinConexion,
    [categorias.errorOriginal, recetas.errorOriginal],
    categorias.categorias.length > 0 || recetas.recetas.length > 0,
  );

  async function actualizarInicio() {
    if (ocupado) return;
    if (!(await reintento.comprobar())) return;
    // Ambas consultas conservan lo que ya cargaron si falla la actualización.
    void Promise.all([categorias.actualizar(), recetas.actualizar()]);
  }

  const cabecera = (
    <View>
      <LogoQuePreparamos />
      {categorias.loading && (
        <ActivityIndicator size="large" color="#3E2723" style={s.carga} />
      )}
      {categorias.categorias.length > 0 && (
        <CategoriasInicio
          categorias={categorias.categorias}
          seleccionarCategoria={(categoriaId) =>
            router.navigate({
              pathname: "/(tabs)/explorar",
              params: { categoriaId: categoriaId.toString() },
            })
          }
        />
      )}
      {aviso && (
        <View style={s.aviso}>
          <View style={s.filaAviso}>
            <Ionicons
              name={
                sinConexion
                  ? "cloud-offline-outline"
                  : "information-circle-outline"
              }
              size={23}
              color="#88602B"
              accessible={false}
            />
            <View style={s.textosAviso} accessibilityLiveRegion="polite">
              <Text style={s.tituloAviso}>{aviso.titulo}</Text>
              <Text style={s.mensajeAviso}>
                {reintento.aviso ?? aviso.mensaje}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reintentar cargar categorías y recetas"
            accessibilityState={{ disabled: ocupado, busy: ocupado }}
            disabled={ocupado}
            onPress={actualizarInicio}
            style={({ pressed }) => [
              s.reintentar,
              pressed && s.presionado,
              ocupado && s.deshabilitado,
            ]}
          >
            {ocupado && <ActivityIndicator size="small" color="#B63C00" />}
            <Text style={s.textoReintentar}>
              {reintento.comprobando
                ? "Comprobando conexión…"
                : ocupado
                  ? "Actualizando…"
                  : "Reintentar"}
            </Text>
          </Pressable>
        </View>
      )}
      {categorias.vacio &&
        !categorias.loading &&
        !categorias.enEspera &&
        !aviso && <Text style={s.vacio}>No hay categorías disponibles.</Text>}
    </View>
  );

  return (
    <SafeAreaView style={s.container} edges={["top", "left", "right"]}>
      <RecetasAleatorias
        ComponenteCabecera={cabecera}
        consulta={recetas}
        actualizando={actualizando || reintento.comprobando}
        onActualizar={actualizarInicio}
        avisoVisible={aviso !== null}
      />
    </SafeAreaView>
  );
}
