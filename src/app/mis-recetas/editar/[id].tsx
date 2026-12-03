import CamposReceta from "@/components/crear/CamposReceta";
import { AppButton } from "@/components/ui/appButton";
import { BotonVolver } from "@/components/ui/botonVolver";
import useAccesoCrear from "@/hooks/useAccesoCrear";
import useCabecerasImagenReceta from "@/hooks/useCabecerasImagenReceta";
import { useConexion } from "@/hooks/useConexion";
import useDetalleMiReceta from "@/hooks/useDetalleMiReceta";
import useEditarMiReceta, {
  type ModoEdicionReceta,
} from "@/hooks/useEditarMiReceta";
import { stylesCrear as estilos } from "@/styles/formulariocrear.styles";
import { Data } from "@/types/responses/detalleMisRecetas.response";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
const EditarMiReceta = () => {
  const { id: parametro, modo: modoRuta, desdeRechazo } = useLocalSearchParams<{
    id: string;
    modo?: string;
    desdeRechazo?: string;
  }>();
  const modo = modoRuta === "correccion" ? "correccion" : "privada";
  const id =
    typeof parametro === "string" && /^[1-9]\d*$/.test(parametro)
      ? Number(parametro)
      : NaN;

  const acceso = useAccesoCrear();

  if (
    Number.isSafeInteger(id) &&
    acceso.estadoAcceso === "permitido" &&
    acceso.usuarioId !== null
  ) {
    // Una clave distinta reinicia la pantalla al cambiar de cuenta o receta.
    return (
      <CargarEditor
        key={`${acceso.usuarioId}:${id}:${modo}`}
        id={id}
        usuarioId={acceso.usuarioId}
        modo={modo}
        editarTrasRechazo={desdeRechazo === "1"}
      />
    );
  }

  return (
    <PantallaEditor modo={modo}>
      <Text style={estilos.avisoAcceso}>
        {!Number.isSafeInteger(id)
          ? "La receta indicada no es válida."
          : acceso.estadoAcceso === "invitado"
            ? "Inicia sesión para editar tu receta."
            : (acceso.mensajeError ?? "Comprobando tu sesión…")}
      </Text>

      {acceso.estadoAcceso === "error" && (
        <AppButton
          label="Reintentar"
          onPress={() => void acceso.comprobarAcceso()}
        />
      )}
    </PantallaEditor>
  );
};

export default EditarMiReceta;

function CargarEditor({
  id,
  usuarioId,
  modo,
  editarTrasRechazo,
}: {
  id: number;
  usuarioId: number;
  modo: ModoEdicionReceta;
  editarTrasRechazo: boolean;
}) {
  const consulta = useDetalleMiReceta(usuarioId, id);
  const { sinConexion } = useConexion();
  const [inicial, setInicial] = useState<Data | null>(null);

  useEffect(() => {
    if (consulta.isFetchedAfterMount && consulta.isSuccess && consulta.receta) {
      setInicial((anterior) => anterior ?? consulta.receta ?? null);
    }
  }, [consulta.isFetchedAfterMount, consulta.isSuccess, consulta.receta]);

  if (inicial && consulta.receta) {
    return (
      <Editor
        usuarioId={usuarioId}
        inicial={inicial}
        vigente={consulta.receta}
        modo={modo}
        editarTrasRechazo={editarTrasRechazo}
        obtenerVigente={async () => {
          const resultado = await consulta.refetch({ throwOnError: true });

          if (!resultado.isSuccess || !resultado.data) {
            throw new Error("No se pudo recargar la receta.");
          }

          return resultado.data;
        }}
      />
    );
  }
  const sinRed = sinConexion || consulta.isPaused;
  const cargando = !sinRed && !consulta.isError;

  return (
    <PantallaEditor id={id} modo={modo}>
      {cargando ? (
        <ActivityIndicator accessibilityLabel="Cargando receta" />
      ) : (
        <>
          <Text style={estilos.avisoAcceso}>
            {sinRed
              ? "Conéctate a internet para cargar la receta."
              : obtenerMensajeError(consulta.error)}
          </Text>
          <AppButton
            label="Reintentar"
            disabled={sinRed}
            onPress={() => void consulta.refetch({ cancelRefetch: false })}
          />
        </>
      )}
    </PantallaEditor>
  );
}

function Editor({
  usuarioId,
  inicial,
  vigente,
  modo,
  editarTrasRechazo,
  obtenerVigente,
}: {
  usuarioId: number;
  inicial: Data;
  vigente: Data;
  modo: ModoEdicionReceta;
  editarTrasRechazo: boolean;
  obtenerVigente: () => Promise<Data>;
}) {
  const navegacion = useNavigation();
  const { cabecerasImagen, errorCabeceraImagen } =
    useCabecerasImagenReceta(usuarioId);
  const [confirmar, setConfirmar] = useState(false);

  const esCorreccion = modo === "correccion";
  const editor = useEditarMiReceta(
    usuarioId,
    inicial,
    obtenerVigente,
    (solicitud) => {
      if (!navegacion.isFocused()) return;
      if (solicitud) {
        router.replace({
          pathname: "/mis-solicitudes/[id]",
          params: { id: solicitud.id },
        });
      } else {
        router.dismissTo({
          pathname: "/mis-recetas/[id]",
          params: { id: inicial.id, ...(editarTrasRechazo && { gestionar: "1" }) },
        });
      }
    },
    modo,
  );

  const ocupado = editor.guardando || editor.recargando;
  const pendiente = vigente.solicitud_pendiente;

  return (
    <PantallaEditor id={inicial.id} modo={modo} ocupado={ocupado}>
      {pendiente ? (
        <>
          <Text style={estilos.avisoAcceso}>
            Esta receta tiene una solicitud pendiente.
          </Text>
          <AppButton
            label="Ver solicitud"
            disabled={ocupado}
            onPress={() =>
              router.replace({
                pathname: "/mis-solicitudes/[id]",
                params: { id: pendiente.id },
              })
            }
          />
        </>
      ) : !editor.editable || vigente.visibilidad !== editor.base.visibilidad ? (
        <Text style={estilos.avisoAcceso}>
          {esCorreccion
            ? "Las correcciones se envían sobre una receta publicada."
            : "Esta receta ya no está disponible para edición privada."}
        </Text>
      ) : (
        <>
          {esCorreccion ? (
            <Text style={estilos.avisoAcceso}>
              La versión aprobada seguirá visible mientras se revisa tu propuesta.
            </Text>
          ) : editarTrasRechazo ? (
            <Text style={estilos.avisoAcceso}>
              Guarda los cambios y vuelve a publicar la receta desde el detalle.
            </Text>
          ) : null}
          {errorCabeceraImagen && (
            <Text style={estilos.avisoAcceso}>{errorCabeceraImagen}</Text>
          )}

          <View
            key={editor.campos.claveFormulario}
            pointerEvents={ocupado ? "none" : "auto"}
          >
            <CamposReceta
              campos={editor.campos}
              editarIngredientes
              fotoVigente={
                cabecerasImagen
                  ? { uri: editor.base.imagen_url, headers: cabecerasImagen }
                  : undefined
              }
            />
          </View>

          {editor.error && (
            <Text accessibilityRole="alert" style={estilos.avisoAcceso}>
              {editor.error}
            </Text>
          )}

          {editor.sinConexion && (
            <Text style={estilos.avisoAcceso}>
              {esCorreccion
                ? "Conéctate a internet para enviar o recargar."
                : "Conéctate a internet para guardar o recargar."}
            </Text>
          )}

          {editor.conflicto && (
            <View style={estilos.seccion}>
              <Text accessibilityRole="alert">
                La receta cambió en el servidor. Tus cambios siguen en el
                formulario.
              </Text>

              {confirmar ? (
                <>
                  <Text>
                    Si recargas correctamente, se reemplazarán tus cambios sin
                    guardar.
                  </Text>
                  <AppButton
                    label="Recargar y reemplazar"
                    disabled={
                      ocupado ||
                      editor.sinConexion ||
                      editor.campos.imagenSeleccionada
                    }
                    onPress={() => {
                      setConfirmar(false);
                      void editor.recargar();
                    }}
                  />
                  <AppButton
                    label="Conservar mis cambios"
                    variant="secundario"
                    onPress={() => setConfirmar(false)}
                  />
                </>
              ) : (
                <AppButton
                  label="Recargar receta"
                  variant="secundario"
                  loading={editor.recargando}
                  disabled={
                    editor.sinConexion || editor.campos.imagenSeleccionada
                  }
                  onPress={() => setConfirmar(true)}
                />
              )}
            </View>
          )}

          <AppButton
            label={esCorreccion ? "Enviar corrección" : "Guardar cambios"}
            loading={editor.guardando}
            loadingLabel={esCorreccion ? "Enviando…" : "Guardando…"}
            disabled={
              ocupado ||
              editor.conflicto ||
              editor.sinConexion ||
              editor.campos.imagenSeleccionada
            }
            onPress={() => void editor.guardar()}
          />
        </>
      )}
    </PantallaEditor>
  );
}

function PantallaEditor({
  id,
  modo,
  ocupado,
  children,
}: {
  id?: number;
  modo: ModoEdicionReceta;
  ocupado?: boolean;
  children: React.ReactNode;
}) {
  return (
    <SafeAreaView
      style={estilos.pantalla}
      edges={["top", "left", "right", "bottom"]}
    >
      <KeyboardAvoidingView
        style={estilos.pantalla}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[estilos.contenido, estilos.contenidoBorrador]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={estilos.encabezadoBorrador}>
            <BotonVolver
              variante="blanco"
              deshabilitado={ocupado}
              rutaAlternativa={
                id === undefined
                  ? "/mis-recetas/index"
                  : { pathname: "/mis-recetas/[id]", params: { id } }
              }
            />
            <Text
              accessibilityRole="header"
              style={[estilos.titulo, estilos.tituloBorrador]}
            >
              {modo === "correccion" ? "Corregir receta" : "Editar receta"}
            </Text>
          </View>

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
