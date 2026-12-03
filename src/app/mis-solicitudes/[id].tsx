import EstadoListado from "@/components/mis-recetas/EstadoListado";
import PantallaSolicitudes from "@/components/mis-recetas/PantallaSolicitudes";
import ResumenSolicitud from "@/components/mis-recetas/ResumenSolicitud";
import { ContenidoReceta } from "@/components/recetas/ContenidoReceta";
import { FotoReceta } from "@/components/recetas/FotoReceta";
import { DatosReceta } from "@/components/recetas/InformacionReceta";
import { AppButton } from "@/components/ui/appButton";
import { TemaFormulario } from "@/constants/theme";
import useCabecerasImagenReceta from "@/hooks/useCabecerasImagenReceta";
import { useDetalleSolicitud } from "@/hooks/useMisSolicitudes";
import { styles } from "@/styles/receta.styles";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

export default function DetalleSolicitud() {
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
  const id =
    typeof parametro === "string" && /^[1-9]\d*$/.test(parametro)
      ? Number(parametro)
      : NaN;
  const idValido = Number.isSafeInteger(id);

  return (
    <PantallaSolicitudes
      titulo="Solicitud"
      rutaAnterior="/mis-solicitudes"
      volverA={idValido ? `/mis-solicitudes/${id}` : "/mis-solicitudes"}
    >
      {(usuarioId) =>
        idValido ? (
          <DetalleConSesion key={id} usuarioId={usuarioId} id={id} />
        ) : (
          <View style={styles.estadoContenedorError}>
            <EstadoListado mensaje="La solicitud indicada no es válida." />
          </View>
        )
      }
    </PantallaSolicitudes>
  );
}

function DetalleConSesion({ usuarioId, id }: { usuarioId: number; id: number }) {
  const {
    consulta,
    solicitud,
    sinConexion,
    actualizar,
    puedeCancelar,
    cancelar,
    mutacion,
  } = useDetalleSolicitud(usuarioId, id);
  const { cabecerasImagen, errorCabeceraImagen } =
    useCabecerasImagenReceta(usuarioId);
  const [confirmando, setConfirmando] = useState(false);
  const sinRed = sinConexion || consulta.isPaused;

  if (!solicitud) {
    const cargando = !sinRed && !consulta.isError;
    const mensaje = consulta.isError
      ? obtenerMensajeError(consulta.error) ?? "No pudimos cargar la solicitud."
      : sinRed
        ? "Conéctate a internet para cargar la solicitud."
        : "Cargando la solicitud…";

    return (
      <View style={styles.estadoContenedorError}>
        <EstadoListado
          mensaje={mensaje}
          cargando={cargando}
          reintentar={
            consulta.isError && !sinRed && !consulta.isFetching ? actualizar : undefined
          }
        />
      </View>
    );
  }

  const { contenido, estado, tipo } = solicitud;
  const errorCancelacion =
    estado === "cancelada" ? null : obtenerMensajeError(mutacion.error);

  return (
    <ScrollView
      contentContainerStyle={s.contenido}
      refreshControl={
        sinRed ? undefined : (
          <RefreshControl refreshing={consulta.isRefetching} onRefresh={actualizar} />
        )
      }
    >
      <View style={s.resumen}>
        <ResumenSolicitud solicitud={solicitud} />

        {sinRed ? (
          <Text style={s.texto}>Sin conexión. Mostrando la última consulta.</Text>
        ) : consulta.isRefetchError && (
          <EstadoListado
            mensaje="No pudimos actualizar el estado de la solicitud."
            reintentar={!consulta.isFetching ? actualizar : undefined}
          />
        )}

        {errorCancelacion && (
          <Text accessibilityRole="alert" style={s.error}>
            {errorCancelacion}
          </Text>
        )}

        {estado === "rechazada" && (
          <AppButton
            label={
              tipo === "publicacion"
                ? "Editar receta privada"
                : "Preparar nueva corrección"
            }
            onPress={() =>
              router.push({
                pathname: "/mis-recetas/editar/[id]",
                params: {
                  id: solicitud.recetaId,
                  ...(tipo === "correccion"
                    ? { modo: "correccion" }
                    : { desdeRechazo: "1" }),
                },
              })
            }
          />
        )}

        {estado === "pendiente" && (
          confirmando ? (
            <View style={s.acciones}>
              <Text style={s.texto}>
                {tipo === "publicacion"
                  ? "Tu receta seguirá privada y podrás volver a editarla."
                  : "La versión publicada y sus valoraciones se conservarán."}
              </Text>
              <AppButton
                label="Confirmar cancelación"
                disabled={!puedeCancelar}
                onPress={() => {
                  setConfirmando(false);
                  void cancelar();
                }}
              />
              <AppButton
                label="Mantener solicitud"
                variant="secundario"
                onPress={() => setConfirmando(false)}
              />
            </View>
          ) : (
            <AppButton
              label="Cancelar solicitud"
              variant="secundario"
              disabled={!puedeCancelar}
              loading={mutacion.isPending}
              loadingLabel="Cancelando solicitud…"
              onPress={() => setConfirmando(true)}
            />
          )
        )}
      </View>

      <View style={s.propuesta}>
        <Text accessibilityRole="header" style={s.seccion}>
          Propuesta enviada
        </Text>
        <Text style={styles.titulo}>{contenido.nombre}</Text>
        <Text selectable style={s.texto}>
          {contenido.descripcion}
        </Text>
        {errorCabeceraImagen && <Text style={s.texto}>{errorCabeceraImagen}</Text>}
      </View>

      <FotoReceta
        key={consulta.dataUpdatedAt}
        uri={cabecerasImagen ? contenido.imagenUrl : null}
        cabeceras={cabecerasImagen ?? undefined}
        style={styles.imagen}
      />
      <DatosReceta
        receta={{
          categoria: contenido.categoria,
          subcategoria: contenido.subcategoria,
          porciones: contenido.porciones,
          tiempo_preparacion: contenido.tiempoPreparacion,
        }}
      />
      <ContenidoReceta receta={contenido} />
    </ScrollView>
  );
}

const { colores, fuente, fuenteEtiqueta } = TemaFormulario;
const s = StyleSheet.create({
  contenido: { paddingBottom: 24 },
  resumen: {
    marginHorizontal: 16,
    padding: 14,
    gap: 12,
    borderRadius: TemaFormulario.radioCampo,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.campo,
  },
  acciones: { gap: 8 },
  propuesta: { margin: 16, gap: 5 },
  seccion: { color: colores.secundario, fontFamily: fuenteEtiqueta, fontSize: 15 },
  texto: { color: colores.texto, fontFamily: fuente, lineHeight: 21 },
  error: { color: colores.error, fontFamily: fuente, lineHeight: 21 },
});
