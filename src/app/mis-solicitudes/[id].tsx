import EstadoListado from "@/components/mis-recetas/EstadoListado";
import PantallaRecetasCuenta from "@/components/mis-recetas/PantallaRecetasCuenta";
import ResumenSolicitud from "@/components/mis-recetas/ResumenSolicitud";
import { BotonLecturaReceta } from "@/components/recetas/BotonLecturaReceta";
import { ContenidoReceta } from "@/components/recetas/ContenidoReceta";
import { FotoReceta } from "@/components/recetas/FotoReceta";
import { DatosReceta } from "@/components/recetas/InformacionReceta";
import { AppButton } from "@/components/ui/appButton";
import { TemaFormulario } from "@/constants/theme";
import useCabecerasImagenReceta from "@/hooks/useCabecerasImagenReceta";
import { useDetalleSolicitud } from "@/hooks/useMisSolicitudes";
import { styles } from "@/styles/receta.styles";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function DetalleSolicitud() {
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
  const id =
    typeof parametro === "string" && /^[1-9]\d*$/.test(parametro)
      ? Number(parametro)
      : NaN;
  const idValido = Number.isSafeInteger(id);

  return (
    <PantallaRecetasCuenta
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
    </PantallaRecetasCuenta>
  );
}

function DetalleConSesion({
  usuarioId,
  id,
}: {
  usuarioId: number;
  id: number;
}) {
  const {
    consulta,
    consultaEliminacion,
    solicitud,
    sinConexion,
    actualizar,
    refrescandoManualmente,
    refrescarManualmente,
    puedeReenviar,
    puedeCancelar,
    cancelar,
    mutacion,
  } = useDetalleSolicitud(usuarioId, id);
  const { cabecerasImagen, errorCabeceraImagen } =
    useCabecerasImagenReceta(usuarioId);
  const [confirmando, setConfirmando] = useState(false);
  const [propuestaAbierta, setPropuestaAbierta] = useState(false);
  const sinRed = sinConexion || consulta.isPaused;

  if (!solicitud) {
    const cargando = !sinRed && !consulta.isError;
    const mensaje = consulta.isError
      ? (obtenerMensajeError(consulta.error) ??
        "No pudimos cargar la solicitud.")
      : sinRed
        ? "Conéctate a internet para cargar la solicitud."
        : "Cargando la solicitud…";

    return (
      <View style={styles.estadoContenedorError}>
        <EstadoListado
          mensaje={mensaje}
          cargando={cargando}
          reintentar={
            consulta.isError && !sinRed && !consulta.isFetching
              ? actualizar
              : undefined
          }
        />
      </View>
    );
  }

  const { contenido, estado, tipo } = solicitud;
  const recetaEliminada = consultaEliminacion.data === true;
  const propuestaPlegable = consultaEliminacion.data !== false;
  const errorCancelacion =
    estado === "cancelada" || recetaEliminada
      ? null
      : obtenerMensajeError(mutacion.error);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={s.contenido}
      refreshControl={
        sinRed ? undefined : (
          <RefreshControl
            refreshing={refrescandoManualmente}
            onRefresh={refrescarManualmente}
          />
        )
      }
    >
      <View style={s.resumen}>
        <ResumenSolicitud solicitud={solicitud} />

        {recetaEliminada && (
          <View style={s.avisoEliminacion}>
            <Text accessibilityLiveRegion="polite" style={s.tituloEliminacion}>
              Receta eliminada
            </Text>
            <Text style={s.texto}>{contenido.nombre}</Text>
          </View>
        )}

        {sinRed ? (
          <Text style={s.texto}>
            Sin conexión. Mostrando la última consulta.
          </Text>
        ) : (
          consulta.isRefetchError && (
            <EstadoListado
              mensaje="No pudimos actualizar el estado de la solicitud."
              reintentar={!consulta.isFetching ? actualizar : undefined}
            />
          )
        )}

        {errorCancelacion && (
          <Text accessibilityRole="alert" style={s.error}>
            {errorCancelacion}
          </Text>
        )}

        {consultaEliminacion.isError && !recetaEliminada && !sinRed && (
          <EstadoListado
            mensaje="No pudimos comprobar si la receta sigue disponible."
            reintentar={
              consultaEliminacion.isFetching
                ? undefined
                : () =>
                    void consultaEliminacion.refetch({ cancelRefetch: false })
            }
          />
        )}

        {puedeReenviar && (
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

        {estado === "pendiente" && !recetaEliminada && (
          <View style={s.acciones}>
            {confirmando ? (
              <>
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
              </>
            ) : (
              <AppButton
                label="Cancelar solicitud"
                variant="secundario"
                disabled={!puedeCancelar}
                loading={mutacion.isPending}
                loadingLabel="Cancelando solicitud…"
                onPress={() => setConfirmando(true)}
                style={s.botonCancelar}
                textStyle={s.textoCancelar}
              />
            )}
          </View>
        )}
      </View>

      {propuestaPlegable && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: propuestaAbierta }}
          onPress={() => setPropuestaAbierta((abierta) => !abierta)}
          style={s.botonPropuesta}
        >
          <Text style={s.seccion}>
            {propuestaAbierta ? "Ocultar propuesta" : "Ver propuesta enviada"}
          </Text>
          <Ionicons
            name={propuestaAbierta ? "chevron-up" : "chevron-down"}
            size={20}
            color={colores.texto}
          />
        </Pressable>
      )}

      {(!propuestaPlegable || propuestaAbierta) && (
        <>
          <View style={s.propuesta}>
            <Text accessibilityRole="header" style={s.seccion}>
              Propuesta enviada
            </Text>
            {errorCabeceraImagen && (
              <Text style={s.texto}>{errorCabeceraImagen}</Text>
            )}
          </View>
          <FotoReceta
            key={consulta.dataUpdatedAt}
            uri={cabecerasImagen ? contenido.imagenUrl : null}
            cabeceras={cabecerasImagen ?? undefined}
            style={styles.imagen}
          />
          <View style={[styles.encabezadoFila, s.encabezadoReceta]}>
            <View style={styles.encabezadoTextos}>
              <Text accessibilityRole="header" style={styles.titulo}>
                {contenido.nombre}
              </Text>
              <Text selectable style={styles.descripcion}>
                {contenido.descripcion}
              </Text>
            </View>
          </View>
          <DatosReceta
            receta={{
              categoria: contenido.categoria,
              subcategoria: contenido.subcategoria,
              porciones: contenido.porciones,
              tiempo_preparacion: contenido.tiempoPreparacion,
            }}
          />
          <ContenidoReceta
            receta={contenido}
            accionPreparacion={<BotonLecturaReceta pasos={contenido.pasos} />}
          />
        </>
      )}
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
  acciones: {
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colores.borde,
  },
  botonCancelar: {
    alignSelf: "flex-end",
    minHeight: 44,
    maxWidth: "100%",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colores.error,
  },
  textoCancelar: { color: colores.error, fontSize: 14, textAlign: "center" },
  avisoEliminacion: {
    gap: 4,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colores.borde,
  },
  tituloEliminacion: {
    color: colores.error,
    fontFamily: fuenteEtiqueta,
    fontSize: 15,
  },
  botonPropuesta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 44,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: TemaFormulario.radioCampo,
    backgroundColor: colores.campo,
  },
  propuesta: { marginHorizontal: 16, marginVertical: 12, gap: 5 },
  encabezadoReceta: { marginHorizontal: 16, marginTop: 10 },
  seccion: {
    color: colores.secundario,
    fontFamily: fuenteEtiqueta,
    fontSize: 15,
  },
  texto: { color: colores.texto, fontFamily: fuente, lineHeight: 21 },
  error: { color: colores.error, fontFamily: fuente, lineHeight: 21 },
});
