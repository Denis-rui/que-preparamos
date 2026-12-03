import { TemaFormulario } from "@/constants/theme";
import { useConexion } from "@/hooks/useConexion";
import useMisRecetas from "@/hooks/useMisRecetas";
import type { MisRecetas } from "@/types/mis-recetas";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { isAxiosError } from "axios";
import { FlatList, StyleSheet, Text, View } from "react-native";
import EstadoListado from "./EstadoListado";

export default function MisRecetasEliminadas({ usuarioId }: { usuarioId: number }) {
  const { consultaGuardada: consulta, recetas } = useMisRecetas(usuarioId, "eliminadas");
  const { sinConexion } = useConexion();
  const sinRed = sinConexion || consulta.isPaused;
  const puedeConsultar = !sinRed && !consulta.isFetching;
  const sinAcceso = isAxiosError(consulta.error) && (
    [401, 403].includes(consulta.error.response?.status ?? 0) ||
    consulta.error.code === "SESION_CAMBIADA" ||
    consulta.error.code === "SESION_NO_ENCONTRADA"
  );

  function actualizar() {
    if (puedeConsultar) void consulta.refetch({ cancelRefetch: false });
  }

  function cargarMas() {
    if (puedeConsultar && consulta.hasNextPage) {
      void consulta.fetchNextPage({ cancelRefetch: false });
    }
  }

  if (sinAcceso || !consulta.data) {
    const cargando = !sinRed && !consulta.isError;
    const mensaje = consulta.isError
      ? obtenerMensajeError(consulta.error) ?? "No pudimos cargar las eliminaciones."
      : sinRed
        ? "Conéctate a internet para consultar el historial."
        : "Cargando el historial…";
    return (
      <View style={s.avisoInicial}>
        <EstadoListado
          mensaje={mensaje}
          cargando={cargando}
          reintentar={consulta.isError && puedeConsultar ? actualizar : undefined}
        />
      </View>
    );
  }

  return (
    <FlatList
      data={recetas}
      keyExtractor={(receta) => String(receta.id)}
      contentContainerStyle={s.lista}
      showsVerticalScrollIndicator={false}
      onRefresh={sinRed ? undefined : actualizar}
      refreshing={consulta.isRefetching && !sinRed}
      onEndReached={() => {
        if (!consulta.isFetchNextPageError) cargarMas();
      }}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={sinRed ? (
        <Text style={s.texto}>Sin conexión. Mostrando la última consulta.</Text>
      ) : consulta.isRefetchError ? (
        <EstadoListado mensaje="No pudimos actualizar el historial." reintentar={actualizar} />
      ) : undefined}
      ListEmptyComponent={<EstadoListado mensaje="Aún no tienes recetas eliminadas." />}
      ListFooterComponent={consulta.isFetchingNextPage ? (
        <EstadoListado mensaje="Cargando más eliminaciones…" cargando />
      ) : consulta.isFetchNextPageError ? (
        <EstadoListado
          mensaje="No pudimos cargar más eliminaciones."
          reintentar={puedeConsultar ? cargarMas : undefined}
        />
      ) : undefined}
      renderItem={({ item }) => <TarjetaEliminada receta={item} />}
    />
  );
}

function TarjetaEliminada({ receta }: { receta: MisRecetas }) {
  const eliminacion = receta.eliminacion;
  const fecha = eliminacion?.fecha;
  const fechaVisible = fecha && Number.isFinite(fecha.getTime())
    ? fecha.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" })
    : null;
  const origen = eliminacion?.tipo === "autor"
    ? "Eliminada por ti"
    : eliminacion?.tipo === "administracion"
      ? "Eliminada por administración"
      : null;
  const datos = [fechaVisible, origen].filter(Boolean).join(" · ");

  return (
    <View style={s.tarjeta}>
      <View style={s.encabezado}>
        <Text style={s.nombre}>{receta.nombre}</Text>
        <Text style={s.eliminada}>Eliminada</Text>
      </View>
      {datos ? <Text style={s.texto}>{datos}</Text> : null}
      {eliminacion?.motivo ? (
        <View style={s.recuadroMotivo}>
          <Text style={s.tituloMotivo}>Motivo</Text>
          <Text selectable style={s.texto}>{eliminacion.motivo}</Text>
        </View>
      ) : null}
    </View>
  );
}

const { colores, fuente, fuenteEtiqueta } = TemaFormulario;
const s = StyleSheet.create({
  avisoInicial: { flex: 1, justifyContent: "center", padding: 20 },
  lista: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  tarjeta: {
    padding: 13,
    gap: 8,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: TemaFormulario.radioCampo,
    backgroundColor: colores.campo,
  },
  encabezado: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  nombre: { flexGrow: 1, flexShrink: 1, fontFamily: fuenteEtiqueta, color: colores.texto, fontSize: 17 },
  eliminada: {
    marginStart: "auto",
    backgroundColor: colores.deshabilitado,
    color: colores.texto,
    fontFamily: fuenteEtiqueta,
    fontSize: 13,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  texto: { color: colores.secundario, fontFamily: fuente, lineHeight: 20 },
  recuadroMotivo: { gap: 4, padding: 10, borderRadius: 10, backgroundColor: colores.fondo },
  tituloMotivo: { color: colores.texto, fontFamily: fuenteEtiqueta },
});
