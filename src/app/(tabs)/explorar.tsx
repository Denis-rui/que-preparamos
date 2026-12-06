import { Buscador } from "@/components/Buscador";
import { SelectorFiltro } from "@/components/selectorFiltro";
import { useCategorias } from "@/hooks/useCategorias";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { FotoReceta } from "@/components/recetas/FotoReceta";
import { TarjetaReceta } from "@/components/recetas/TarjetaReceta";
import { useConexion } from "@/hooks/useConexion";
import { useRecetas } from "@/hooks/useRecetas";
import { useReintentoConexion } from "@/hooks/useReintentoConexion";
import { styles } from "@/styles/explorar.styles";
import { Image } from "expo-image";

import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, Path, Text as SvgText, TextPath } from "react-native-svg";

export default function Explorar() {
  //Recibimos el ID
  const parametros = useLocalSearchParams<{
    categoriaId?: string | string[];
  }>();

  const valor = Array.isArray(parametros.categoriaId)
    ? parametros.categoriaId[0]
    : parametros.categoriaId;

  //pasamos texto a numero
  const num = Number(valor);

  const categoriaId = Number.isSafeInteger(num) && num > 0 ? num : undefined;

  //Categorias y subcategorias
  const {
    categorias,
    loading: cargandoCategorias,
    error: errorCategorias,
  } = useCategorias();

  const categoria = categorias.find((item) => item.id === categoriaId);

  //Guardamos la categoria
  const [seleccionSubcategoria, setSeleccionSubcategoria] = useState<{
    categoriaId: number;
    id: number;
  } | null>(null);

  const subcategoriaId =
    seleccionSubcategoria?.categoriaId === categoriaId
      ? seleccionSubcategoria?.id
      : undefined;

  //Limpiamos filtro si llega nueva petición
  useEffect(() => {
    setSeleccionSubcategoria(null);
  }, [valor]);

  const [texto, setTexto] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const termino = texto.trim();

  // Esperamos una pausa para buscar mientras se escribe.
  useEffect(() => {
    if (!termino) return;
    const temporizador = setTimeout(() => setBusqueda(termino), 400);
    return () => clearTimeout(temporizador);
  }, [termino]);

  const { sinConexion } = useConexion();
  const reintento = useReintentoConexion(sinConexion);
  const {
    recetas,
    loading,
    actualizando,
    enEspera,
    error,
    actualizar,
    cargandoMas,
    hayMas,
    cargarMas,
    errorCargaMas,
  } = useRecetas({
    buscar: busqueda || undefined,
    categoriaId,
    subcategoriaId,
  });
  const esperandoTexto = termino !== busqueda;
  const resultados = esperandoTexto ? [] : recetas;
  const errorVisible = esperandoTexto ? null : error;
  const buscando = esperandoTexto || loading;

  async function actualizarLista() {
    if (esperandoTexto || actualizando || cargandoMas || reintento.comprobando)
      return;
    if (await reintento.comprobar()) void actualizar();
  }

  const [altoLista, setAltoLista] = useState(0);
  const altoTarjeta = Math.max(130, (altoLista - 28) / 3);

  return (
    <SafeAreaView style={styles.contenedor} edges={["top", "left", "right"]}>
      {/* Esta secci?n queda fuera de la lista para permanecer fija. */}
      <View style={styles.cabeceraFija}>
        <View style={styles.cabecera}>
          {/* Conservamos la frase de Explorar y el sombrero de Inicio. */}
          <View style={styles.marca}>
            <Image
              source={require("../../assets/imagenes/icono_sombrero_chef.png")}
              style={styles.sombrero}
              contentFit="contain"
            />
            <View
              style={styles.tituloCurvo}
              accessible
              accessibilityRole="header"
              accessibilityLabel="Exploremos"
            >
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 230 64"
                accessible={false}
              >
                <Defs>
                  <Path id="arcoExplorar" d="M 6 52 Q 115 24 224 52" />
                </Defs>
                <SvgText
                  fill="#512013"
                  fontFamily="Lobster_400Regular"
                  fontSize={38}
                  letterSpacing={-1.2}
                  textAnchor="middle"
                >
                  <TextPath
                    href="#arcoExplorar"
                    startOffset="50%"
                    spacing="exact"
                  >
                    Exploremos
                  </TextPath>
                </SvgText>
              </Svg>
            </View>
            {/* El subtítulo sigue su propio arco para mantener la palabra centrada. */}
            <View
              style={styles.subtituloCurvo}
              accessible
              accessibilityLabel="Juntos"
            >
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 180 48"
                accessible={false}
              >
                <Defs>
                  <Path id="arcoJuntos" d="M 12 38 Q 90 16 168 38" />
                </Defs>
                <SvgText
                  fill="#FF5008"
                  fontFamily="Lobster_400Regular"
                  fontSize={30}
                  letterSpacing={-0.9}
                  textAnchor="middle"
                >
                  <TextPath
                    href="#arcoJuntos"
                    startOffset="50%"
                    spacing="exact"
                  >
                    Juntos
                  </TextPath>
                </SvgText>
              </Svg>
            </View>
            <Image
              source={require("../../assets/SVG/adornos/hojas_izquierda.svg")}
              style={styles.hojas}
              contentFit="contain"
            />
          </View>
          {/* Usamos la primera foto del catálogo sin realizar otra consulta. */}
          {/* La sombra va fuera del recorte circular para que no se corte. */}
          <View style={styles.sombraPlato}>
            <FotoReceta uri={recetas[0]?.imagen_url} style={styles.plato} />
            {/* Adorno fuera del recorte circular de la fotografía. */}
            <Image
              source={require("../../assets/SVG/adornos/hojas_avatar_izquierda.svg")}
              style={styles.hojasPlato}
              contentFit="contain"
              accessible={false}
              pointerEvents="none"
            />
          </View>
        </View>
        <Buscador
          valor={texto}
          onChangeText={(nuevoTexto) => {
            setTexto(nuevoTexto);
            if (!nuevoTexto.trim()) setBusqueda("");
          }}
          onSubmit={() => setBusqueda(termino)}
          placeholder="Ingrese el título de la receta ..."
          variante="amplio"
        />

        {/* Seleccion de categoria y subcategoria */}
        <View style={styles.filtros}>
          <SelectorFiltro
            titulo="Categoria"
            opciones={categorias}
            valor={categoriaId}
            deshabilitado={cargandoCategorias || !!errorCategorias}
            onChange={(id) => {
              setSeleccionSubcategoria(null);

              router.setParams({
                categoriaId: id === undefined ? "" : String(id),
              });
            }}
          />

          <SelectorFiltro
            titulo="Subcategoria"
            opciones={categoria?.subcategorias ?? []}
            valor={subcategoriaId}
            deshabilitado={!categoria}
            onChange={(id) => {
              setSeleccionSubcategoria(
                id !== undefined && categoriaId !== undefined
                  ? { categoriaId, id }
                  : null,
              );
            }}
          />
        </View>
        {cargandoCategorias && <Text>Cargando Categorias...</Text>}

        {errorCategorias && <Text style={styles.error}>{errorCategorias}</Text>}
      </View>
      <View
        style={styles.areaLista}
        onLayout={(event) => setAltoLista(event.nativeEvent.layout.height)}
      >
        <FlatList
          key={JSON.stringify([busqueda, categoriaId, subcategoriaId])}
          style={styles.scroll}
          data={resultados}
          keyExtractor={(receta) => String(receta.id)}
          contentContainerStyle={styles.lista}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshing={(!loading && actualizando) || reintento.comprobando}
          onRefresh={actualizarLista}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (!esperandoTexto && !sinConexion && !reintento.comprobando)
              void cargarMas();
          }}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
          ListHeaderComponent={
            resultados.length > 0 &&
            (actualizando || errorVisible || enEspera || reintento.aviso) ? (
              <View style={styles.estadoActualizacion}>
                {actualizando && <ActivityIndicator color="#FF5008" />}
                <Text
                  style={[styles.mensaje, errorVisible && styles.error]}
                  accessibilityLiveRegion="polite"
                >
                  {reintento.aviso ??
                    (enEspera
                      ? "Sin conexión. Mostramos los resultados guardados."
                      : (errorVisible ?? "Actualizando recetas..."))}
                </Text>
                {errorVisible && !enEspera && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={actualizarLista}
                    disabled={actualizando || reintento.comprobando}
                    style={styles.botonReintentar}
                  >
                    <Text style={styles.textoReintentar}>
                      {reintento.comprobando
                        ? "Comprobando conexión…"
                        : "Reintentar"}
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <TarjetaReceta
              receta={item}
              variante="horizontal"
              alto={altoTarjeta}
            />
          )}
          ListFooterComponent={
            resultados.length > 0 ? (
              <View style={styles.estado}>
                {cargandoMas && <ActivityIndicator color="#FF5008" />}
                <Text style={styles.mensaje} accessibilityLiveRegion="polite">
                  {cargandoMas
                    ? "Cargando más recetas…"
                    : hayMas && sinConexion
                      ? "Conéctate a internet para cargar más recetas."
                      : errorCargaMas
                        ? "No pudimos cargar más recetas. Las anteriores siguen disponibles."
                        : !hayMas
                          ? "Ya viste todas las recetas de estos resultados."
                          : "Desliza para ver más recetas."}
                </Text>
                {hayMas && !cargandoMas && !sinConexion && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      errorCargaMas
                        ? "Reintentar cargar más recetas"
                        : "Cargar más recetas"
                    }
                    disabled={actualizando || reintento.comprobando || enEspera}
                    onPress={() => {
                      void cargarMas(true);
                    }}
                    style={styles.botonReintentar}
                  >
                    <Text style={styles.textoReintentar}>
                      {errorCargaMas ? "Reintentar" : "Cargar más"}
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.estado}>
              {buscando && !enEspera && (
                <ActivityIndicator color="#FF5008" size="large" />
              )}
              <Text
                style={[styles.mensaje, errorVisible && styles.error]}
                accessibilityLiveRegion="polite"
              >
                {reintento.aviso ??
                  (enEspera
                    ? "Sin conexión. Conéctate para consultar las recetas."
                    : buscando
                      ? termino
                        ? "Buscando recetas..."
                        : "Cargando recetas..."
                      : (errorVisible ??
                        (busqueda
                          ? "No se encontraron recetas para esta búsqueda."
                          : categoriaId
                            ? "No hay recetas para estos filtros."
                            : "Todavía no hay recetas para explorar.")))}
              </Text>
              {errorVisible && !enEspera && !buscando && (
                <Pressable
                  accessibilityRole="button"
                  onPress={actualizarLista}
                  disabled={actualizando || reintento.comprobando}
                  style={styles.botonReintentar}
                >
                  <Text style={styles.textoReintentar}>
                    {reintento.comprobando
                      ? "Comprobando conexión…"
                      : "Reintentar"}
                  </Text>
                </Pressable>
              )}
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}
