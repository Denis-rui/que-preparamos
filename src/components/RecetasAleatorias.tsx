import { TarjetaReceta } from "@/components/recetas/TarjetaReceta";
import type { useRecetasResumen } from "@/hooks/useRecetasResumen";
import { styles as s } from "@/styles/recetas-inicio.styles";
import { router } from "expo-router";
import type { ReactElement } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface Props {
  ComponenteCabecera: ReactElement;
  consulta: ReturnType<typeof useRecetasResumen>;
  actualizando: boolean;
  onActualizar: () => void;
  avisoVisible: boolean;
}

export function RecetasAleatorias({
  ComponenteCabecera,
  consulta,
  actualizando,
  onActualizar,
  avisoVisible,
}: Props) {
  const { recetas, loading, enEspera, error, vacio } = consulta;

  return (
    <View style={s.contenedorSeccion}>
      <FlatList
        data={recetas}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={s.filaCuadricula}
        showsVerticalScrollIndicator={false}
        refreshing={actualizando}
        onRefresh={onActualizar}
        ListHeaderComponent={
          <>
            {ComponenteCabecera}
            <View style={s.cabeceraSeccion}>
              <Text style={s.tituloSeccion}>Recomendados para ti</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.push("/(tabs)/explorar")}
              >
                <Text style={s.verTodo}>Ver todo</Text>
              </TouchableOpacity>
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={s.centro}>
            {loading && (
              <>
                <ActivityIndicator size="large" color="#FF5722" />
                <Text>Cargando recomendaciones…</Text>
              </>
            )}
            {!loading && !enEspera && !error && !avisoVisible && vacio && (
              <Text>No hay recetas disponibles por ahora.</Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <TarjetaReceta receta={item} variante="cuadricula" />
        )}
      />
    </View>
  );
}
