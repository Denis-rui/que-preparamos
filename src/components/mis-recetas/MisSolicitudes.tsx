import { TemaFormulario } from "@/constants/theme";
import useMisSolicitudes from "@/hooks/useMisSolicitudes";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import EstadoListado from "./EstadoListado";
import ResumenSolicitud from "./ResumenSolicitud";

export default function MisSolicitudes({ usuarioId }: { usuarioId: number }) {
  const { consulta, sinConexion, actualizar, sinAcceso } =
    useMisSolicitudes(usuarioId);
  const sinRed = sinConexion || consulta.isPaused;
  const reintentar = sinRed || consulta.isFetching ? undefined : actualizar;

  if (sinAcceso || !consulta.data) {
    const cargando = !sinAcceso && !sinRed && !consulta.isError;
    const mensaje =
      sinAcceso || consulta.isError
        ? obtenerMensajeError(consulta.error) ?? "No pudimos cargar tus solicitudes."
        : sinRed
          ? "Conéctate a internet para cargar tus solicitudes."
          : "Cargando tus solicitudes…";

    return (
      <View style={s.avisoInicial}>
        <EstadoListado
          mensaje={mensaje}
          cargando={cargando}
          reintentar={consulta.isError ? reintentar : undefined}
        />
      </View>
    );
  }

  const solicitudes = consulta.data.pages.flatMap((pagina) => pagina.solicitudes);
  function cargarMas() {
    if (!sinRed && !consulta.isFetching && consulta.hasNextPage) {
      void consulta.fetchNextPage({ cancelRefetch: false });
    }
  }

  return (
    <FlatList
      data={solicitudes}
      keyExtractor={(solicitud) => String(solicitud.id)}
      contentContainerStyle={s.lista}
      onRefresh={sinRed ? undefined : actualizar}
      refreshing={consulta.isRefetching && !sinRed}
      onEndReached={() => {
        if (!consulta.isFetchNextPageError) cargarMas();
      }}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={
        sinRed ? (
          <Text style={s.aviso}>Sin conexión. Mostrando la última consulta.</Text>
        ) : consulta.isRefetchError ? (
          <EstadoListado
            mensaje="No pudimos actualizar tus solicitudes."
            reintentar={reintentar}
          />
        ) : undefined
      }
      ListEmptyComponent={<EstadoListado mensaje="Aún no tienes solicitudes." />}
      ListFooterComponent={
        consulta.isFetchingNextPage ? (
          <EstadoListado mensaje="Cargando más solicitudes…" cargando />
        ) : consulta.isFetchNextPageError ? (
          <EstadoListado
            mensaje="No pudimos cargar más solicitudes."
            reintentar={!sinRed ? cargarMas : undefined}
          />
        ) : undefined
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="link"
          accessibilityHint="Abre el detalle de la solicitud"
          onPress={() =>
            router.push({
              pathname: "/mis-solicitudes/[id]",
              params: { id: item.id },
            })
          }
          style={({ pressed }) => [s.tarjeta, pressed && s.presionada]}
        >
          <View style={s.encabezado}>
            <Text style={s.nombre}>{item.recetaNombre}</Text>
            <Ionicons name="chevron-forward" size={20} color={colores.texto} />
          </View>
          <ResumenSolicitud solicitud={item} />
        </Pressable>
      )}
    />
  );
}

const { colores, fuente, fuenteEtiqueta } = TemaFormulario;
const s = StyleSheet.create({
  avisoInicial: { flex: 1, justifyContent: "center", padding: 20 },
  lista: { flexGrow: 1, gap: 12, paddingHorizontal: 16, paddingBottom: 24 },
  aviso: { color: colores.secundario, fontFamily: fuente },
  tarjeta: {
    padding: 14,
    gap: 8,
    backgroundColor: colores.campo,
    borderColor: colores.borde,
    borderWidth: 1,
    borderRadius: TemaFormulario.radioCampo,
  },
  encabezado: { flexDirection: "row", alignItems: "center", gap: 8 },
  nombre: { flex: 1, fontFamily: fuenteEtiqueta, fontSize: 17, color: colores.texto },
  presionada: { opacity: 0.75 },
});
