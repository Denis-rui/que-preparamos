import { styles } from "@/styles/buscador-ingredientes.styles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";

import { Buscador } from "@/components/Buscador";
import { Categoria } from "@/types/categorias";
import { Ingredientes } from "@/types/ingredientes";
import { useBuscarIngredientes } from "../../hooks/useBuscarIngredientes";
import { useCategorias } from "../../hooks/useCategorias";
import { ListaCategorias } from "./ListaCategorias";

interface Props {
  onAgregarIngrediente: (ingrediente: Ingredientes) => void;
  onSeleccionarCategoria?: (categoria: Categoria) => void;
  mostrarCategorias?: boolean;
}

export const BuscadorIngredientes = ({
  onAgregarIngrediente,
  onSeleccionarCategoria,
  mostrarCategorias = true,
}: Props) => {
  const { categorias, loading, error } = useCategorias();

  const [texto, setTexto] = useState("");
  const [categoriasVisible, setCategoriasVisible] = useState(false);
  const [categoriaSeleccionada, setCategoriaSeleccionada] =
    useState<Categoria | null>(null);
  const {
    resultados,
    loading: buscando,
    error: errorBusqueda,
  } = useBuscarIngredientes(texto);

  const alternarCategorias = () => {
    setCategoriasVisible((prev) => !prev);
  };

  const seleccionarCategoria = (categoria: Categoria) => {
    setCategoriaSeleccionada(categoria);
    setCategoriasVisible(false);
    onSeleccionarCategoria?.(categoria);
  };

  const seleccionarIngrediente = (ingrediente: Ingredientes) => {
    onAgregarIngrediente(ingrediente);
    setTexto("");
  };

  return (
    <View style={styles.busquedaContenedor}>
      <View style={styles.sugerenciasContenedor}>
        <Buscador
          valor={texto}
          onChangeText={setTexto}
          placeholder="Escribe un ingrediente"
        />

        {texto.trim().length > 0 && (
          <View style={styles.sugerenciasDropdown}>
            {buscando && (
              <Text style={styles.sugerenciaMensaje}>Buscando...</Text>
            )}

            {!buscando && errorBusqueda && (
              <Text style={[styles.sugerenciaMensaje, styles.sugerenciaError]}>
                {errorBusqueda}
              </Text>
            )}

            {!buscando && !errorBusqueda && resultados.length === 0 && (
              <Text style={styles.sugerenciaMensaje}>
                No se encontraron ingredientes.
              </Text>
            )}

            {!buscando && !errorBusqueda && resultados.length > 0 && (
              <ScrollView
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                {resultados.map((ingrediente) => (
                  <Pressable
                    key={ingrediente.id}
                    style={styles.sugerenciaFila}
                    onPress={() => seleccionarIngrediente(ingrediente)}
                  >
                    <Text style={styles.sugerenciaTexto}>
                      {ingrediente.nombre}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>
        )}
      </View>

      {mostrarCategorias && (
        <View style={styles.categoriasWrapper}>
          <Pressable
            style={({ pressed }) => [
              styles.botonCategorias,
              pressed && styles.pressed,
            ]}
            onPress={alternarCategorias}
          >
            <Text style={styles.botonCategoriasTexto} numberOfLines={1}>
              {categoriaSeleccionada
                ? categoriaSeleccionada.nombre
                : "Categorías"}
            </Text>
            <MaterialCommunityIcons
              name={categoriasVisible ? "chevron-up" : "chevron-down"}
              size={16}
              color="#333"
            />
          </Pressable>

          {categoriasVisible && (
            <View style={styles.dropdown}>
              {loading && (
                <Text style={styles.dropdownMensaje}>
                  Cargando categorías...
                </Text>
              )}

              {error && (
                <Text style={[styles.dropdownMensaje, styles.dropdownError]}>
                  {error}
                </Text>
              )}

              {!loading && !error && (
                <ListaCategorias
                  categorias={categorias}
                  categoriaSeleccionada={categoriaSeleccionada}
                  seleccionarCategoria={seleccionarCategoria}
                />
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

