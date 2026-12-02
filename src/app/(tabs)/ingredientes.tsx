import { styles } from "@/styles/mis_ingredientes.styles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BuscadorIngredientes } from "@/components/ingredientes/BuscadorIngredientes";
import { IconoCanastaVacia } from "@/components/ingredientes/IconoCanastaVacia";
import { useIngredientes } from "@/hooks/useIngredientes";
import { Categoria } from "@/types/categorias";

function agruparEnFilas<T>(array: T[], tamano: number): T[][] {
  const resultado: T[][] = [];
  for (let i = 0; i < array.length; i += tamano) {
    resultado.push(array.slice(i, i + tamano));
  }
  return resultado;
}

// Márgenes (16 + 16) y relleno (12 + 12) del cuadro de ingredientes.
const ESPACIO_LATERAL = 56;
const SEPARACION = 10;
const ANCHO_MINIMO_CHIP = 100;
const MAX_COLUMNAS = 4;

export default function Ingredientes() {
  const [categoriaSeleccionada, setCategoriaSeleccionada] =
    useState<Categoria | null>(null);
  const { ingredientes, agregarIngrediente, quitarIngrediente, limpiarTodo } =
    useIngredientes();

  const buscarRecomendaciones = () => {
    const params: Record<string, string> = {
      ingredientes: ingredientes.map((i) => i.id.toString()).join(","),
    };
    if (categoriaSeleccionada) {
      params.categoriaId = categoriaSeleccionada.id.toString();
    }
    router.push({ pathname: "/recomendaciones", params });
  };

  const sinIngredientes = ingredientes.length === 0;
  const { width, height } = useWindowDimensions();
  // La mascota mantiene su proporción, pero nunca ocupa más del 17 % del alto
  const altoMascota = Math.min((width * 0.83 * 810) / 1942, height * 0.17);
  const compacto = height < 650;
  const anchoMascota = (altoMascota * 1942) / 810;

  const disponible = width - ESPACIO_LATERAL;
  const columnas = Math.min(
    MAX_COLUMNAS,
    Math.max(
      2,
      Math.floor((disponible + SEPARACION) / (ANCHO_MINIMO_CHIP + SEPARACION)),
    ),
  );

  return (
    <SafeAreaView style={styles.contenedor} edges={["top", "left", "right"]}>
      <View style={styles.seccionSuperior}>
        <View style={styles.header}>
          <Image
            source={require("../../assets/SVG/adornos/hojas_izquierda.svg")}
            style={[styles.hoja, styles.hoja_izquierda]}
            contentFit="contain"
          />
          <Text style={styles.titulo}>Mis ingredientes</Text>
          <Image
            source={require("../../assets/SVG/adornos/hojas_derecha.svg")}
            style={[styles.hoja, styles.hoja_derecha]}
            contentFit="contain"
          />
        </View>

        {!compacto && (
          <Image
            source={require("../../assets/imagenes/imagen_de_mis_ing.png")}
            style={[styles.mascota, { width: anchoMascota, height: altoMascota }]}
            contentFit="contain"
          />
        )}

        <BuscadorIngredientes
          onAgregarIngrediente={agregarIngrediente}
          onSeleccionarCategoria={setCategoriaSeleccionada}
        />

        <View style={styles.ingredientesHeader}>
          <View style={styles.ingredientesHeaderIzq}>
            <Image
              source={require("../../assets/SVG/iconos/icono ingredientes añadidos.svg")}
              contentFit="contain"
              style={styles.taza}
            />
            <Text style={styles.ingredientesTitulo}>Ingredientes añadidos</Text>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.limpiarBoton,
              pressed && styles.limpiarBotonPresionado,
            ]}
            onPress={limpiarTodo}
          >
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={16}
              color="#4CAF50"
            />
            <Text style={styles.limpiarTexto}>Limpiar todo</Text>
          </Pressable>
        </View>

        <View style={styles.chipsContenedor}>
          {ingredientes.length === 0 ? (
            <View style={styles.mensajeVacioContenedor}>
              <IconoCanastaVacia size={48} />
              <Text style={styles.mensajeVacioTitulo}>
                Aún no tienes ingredientes
              </Text>
              <Text style={styles.mensajeVacioTexto}>
                ¡Agrega algunos y descubre que puedes preparar!
              </Text>
            </View>
          ) : (
            <ScrollView
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
            >
              {agruparEnFilas(ingredientes, columnas).map((fila, index) => (
                <View key={index} style={styles.chipsFila}>
                  {fila.map((ingrediente) => (
                    <View key={ingrediente.id} style={styles.chip}>
                      <Text
                        style={styles.chipTexto}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {ingrediente.nombre}
                      </Text>
                      <Pressable
                        onPress={() => quitarIngrediente(ingrediente.id)}
                      >
                        <MaterialCommunityIcons
                          name="close"
                          size={16}
                          color="#552414"
                        />
                      </Pressable>
                    </View>
                  ))}
                  {Array.from({ length: columnas - fila.length }).map((_, i) => (
                    <View key={"relleno-" + i} style={styles.chipRelleno} />
                  ))}
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>

      <View style={styles.seccionInferior}>
        <View style={styles.filaBotonBuscar}>
          <Image
            source={require("../../assets/SVG/adornos/hojas_izquierda.svg")}
            style={styles.adornoBoton}
            contentFit="contain"
          />
          <Pressable
            style={({ pressed }) => [
              styles.botonBuscar,
              sinIngredientes && styles.botonBuscarDesactivado,
              pressed && !sinIngredientes && styles.botonBuscarPresionado,
            ]}
            onPress={buscarRecomendaciones}
            disabled={sinIngredientes}
          >
            <MaterialCommunityIcons
              name="magnify"
              size={24}
              color={sinIngredientes ? "#8B7B70" : "#fff"}
            />
            <Text
              style={[
                styles.botonBuscarTexto,
                sinIngredientes && styles.botonBuscarTextoDesactivado,
              ]}
            >
              Buscar recomendaciones
            </Text>
            <MaterialCommunityIcons
              name="arrow-right"
              size={20}
              color={sinIngredientes ? "#8B7B70" : "#fff"}
            />
          </Pressable>
          <Image
            source={require("../../assets/SVG/adornos/hojas_derecha.svg")}
            style={styles.adornoBoton}
            contentFit="contain"
          />
        </View>

        {!compacto && (
          <View style={styles.tipContenedor}>
            <MaterialCommunityIcons
              name="lightbulb-on-outline"
              size={20}
              color="#552414"
            />
            <Text style={styles.tipTexto}>
              Te mostraremos recetas que puedes preparar y los ingredientes que te
              hacen falta
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
