import { TemaFormulario } from "@/constants/theme";
import useMisSolicitudes from "@/hooks/useMisSolicitudes";
import type { FiltroEstadoSolicitud } from "@/types/misSolicitudes.type";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { Host, Picker } from "@expo/ui";
import { MenuView, type MenuComponentRef } from "@expo/ui/community/menu";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import EstadoListado from "./EstadoListado";
import ResumenSolicitud from "./ResumenSolicitud";

const opcionesEstado: { id: FiltroEstadoSolicitud; title: string }[] = [
  { id: "todos", title: "Todos" },
  { id: "pendiente", title: "En revisión" },
  { id: "aprobada", title: "Aprobadas" },
  { id: "rechazada", title: "Rechazadas" },
  { id: "cancelada", title: "Canceladas" },
];

export default function MisSolicitudes({ usuarioId }: { usuarioId: number }) {
  const [estado, setEstado] = useState<FiltroEstadoSolicitud>("todos");
  const { consulta, sinConexion, actualizar, sinAcceso } =
    useMisSolicitudes(usuarioId, estado);
  const sinRed = sinConexion || consulta.isPaused;
  const reintentar = sinRed || consulta.isFetching ? undefined : actualizar;

  function cargarMas() {
    if (!sinRed && !consulta.isFetching && consulta.hasNextPage) {
      void consulta.fetchNextPage({ cancelRefetch: false });
    }
  }

  function mostrarSolicitudes() {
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

    return (
      <FlatList
        key={estado}
        data={consulta.data.pages.flatMap((pagina) => pagina.solicitudes)}
        keyExtractor={(solicitud) => String(solicitud.id)}
        contentContainerStyle={s.lista}
        showsVerticalScrollIndicator={false}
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
        ListEmptyComponent={
          <EstadoListado
            mensaje={
              estado === "todos"
                ? "Aún no tienes solicitudes."
                : "No hay solicitudes en este estado."
            }
          />
        }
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
              <Text style={s.nombre} numberOfLines={2}>
                {item.recetaNombre}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colores.texto} />
            </View>
            <ResumenSolicitud solicitud={item} enTarjeta />
          </Pressable>
        )}
      />
    );
  }

  return (
    <View style={s.pantalla}>
      <FiltroSolicitudes estado={estado} onCambiar={setEstado} />
      {mostrarSolicitudes()}
    </View>
  );
}

function FiltroSolicitudes({
  estado,
  onCambiar,
}: {
  estado: FiltroEstadoSolicitud;
  onCambiar: (estado: FiltroEstadoSolicitud) => void;
}) {
  const menu = useRef<MenuComponentRef>(null);
  const etiqueta = opcionesEstado.find((opcion) => opcion.id === estado)?.title;
  const enAndroid = Platform.OS === "android";

  return (
    <View style={s.filtro}>
      <Text style={s.etiquetaFiltro}>Estado</Text>
      {Platform.OS === "web" ? (
        <Host matchContents colorScheme="light">
          <Picker<FiltroEstadoSolicitud>
            selectedValue={estado}
            onValueChange={onCambiar}
          >
            {opcionesEstado.map(({ id, title }) => (
              <Picker.Item key={id} label={title} value={id} />
            ))}
          </Picker>
        </Host>
      ) : (
        <MenuView
          ref={menu}
          colorScheme="light"
          actions={opcionesEstado.map((opcion) => ({
            ...opcion,
            state: opcion.id === estado ? "on" : "off",
          }))}
          onPressAction={({ nativeEvent }) => {
            const opcion = opcionesEstado.find(
              ({ id }) => id === nativeEvent.event,
            );
            if (opcion) onCambiar(opcion.id);
          }}
        >
          <View
            style={s.valorFiltro}
            accessible={enAndroid ? true : undefined}
            accessibilityRole={enAndroid ? "button" : undefined}
            accessibilityLabel={enAndroid ? `Estado: ${etiqueta}` : undefined}
            accessibilityActions={enAndroid ? [{ name: "activate" }] : undefined}
            onAccessibilityAction={({ nativeEvent }) => {
              if (nativeEvent.actionName === "activate") menu.current?.show();
            }}
          >
            <Text style={s.etiquetaFiltro}>{etiqueta}</Text>
            <Ionicons name="chevron-down" size={16} color={colores.texto} />
          </View>
        </MenuView>
      )}
    </View>
  );
}

const { colores, fuente, fuenteEtiqueta } = TemaFormulario;
const s = StyleSheet.create({
  pantalla: { flex: 1 },
  filtro: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    minHeight: 48,
    paddingStart: 14,
    paddingEnd: 5,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: TemaFormulario.radioCampo,
    backgroundColor: colores.campoResaltado,
  },
  etiquetaFiltro: { fontFamily: fuenteEtiqueta, fontSize: 15, color: colores.texto },
  valorFiltro: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    minWidth: 104,
    minHeight: 44,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colores.fondo,
  },
  avisoInicial: { flex: 1, justifyContent: "center", padding: 20 },
  lista: { flexGrow: 1, gap: 10, paddingHorizontal: 16, paddingBottom: 24 },
  aviso: { color: colores.secundario, fontFamily: fuente },
  tarjeta: {
    padding: 12,
    gap: 6,
    backgroundColor: colores.campo,
    borderColor: colores.borde,
    borderWidth: 1,
    borderRadius: TemaFormulario.radioCampo,
  },
  encabezado: { flexDirection: "row", alignItems: "center", gap: 8 },
  nombre: { flex: 1, fontFamily: fuenteEtiqueta, fontSize: 17, color: colores.texto },
  presionada: { opacity: 0.75 },
});
