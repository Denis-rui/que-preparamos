import CamposReceta from "@/components/crear/CamposReceta";
import { AppButton } from "@/components/ui/appButton";
import { BotonVolver } from "@/components/ui/botonVolver";
import useAccesoCrear from "@/hooks/useAccesoCrear";
import useCabecerasImagenReceta from "@/hooks/useCabecerasImagenReceta";
import { useConexion } from "@/hooks/useConexion";
import useDetalleMiReceta from "@/hooks/useDetalleMiReceta";
import useEditarMiReceta from "@/hooks/useEditarMiReceta";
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
  const { id: parametro } = useLocalSearchParams<{ id: string }>();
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
        key={acceso.usuarioId + ":" + id}
        id={id}
        usuarioId={acceso.usuarioId}
      />
    );
  }

  return (
    <PantallaEditor>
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

function CargarEditor({ id, usuarioId }: { id: number; usuarioId: number }) {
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
    <PantallaEditor id={id}>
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
  obtenerVigente,
}: {
  usuarioId: number;
  inicial: Data;
  obtenerVigente: () => Promise<Data>;
}) {
  const navegacion = useNavigation();
  const { cabecerasImagen, errorCabeceraImagen } =
    useCabecerasImagenReceta(usuarioId);
  const [confirmar, setConfirmar] = useState(false);

  const editor = useEditarMiReceta(usuarioId, inicial, obtenerVigente, () => {
    if (navegacion.isFocused()) {
      router.dismissTo({
        pathname: "/mis-recetas/[id]",
        params: { id: inicial.id },
      });
    }
  });

  const ocupado = editor.guardando || editor.recargando;

  return (
    <PantallaEditor id={inicial.id} ocupado={ocupado}>
      {!editor.editable ? (
        <Text style={estilos.avisoAcceso}>
          Esta receta ya no está disponible para edición privada.
        </Text>
      ) : (
        <>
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
              Conéctate a internet para guardar o recargar.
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
            label="Guardar cambios"
            loading={editor.guardando}
            loadingLabel="Guardando…"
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
  ocupado,
  children,
}: {
  id?: number;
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
              Editar receta
            </Text>
          </View>

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
