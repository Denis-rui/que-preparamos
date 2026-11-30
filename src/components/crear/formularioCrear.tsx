import useFormularioCrear from "@/hooks/useFormularioCrear";
import { stylesCrear } from "@/styles/formulariocrear.styles";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppButton } from "../ui/appButton";
import { BotonVolver } from "../ui/botonVolver";
import Botones from "./Botones";
import CamposReceta from "./camposReceta";
interface Props {
  usuarioId: number;
  avisoAcceso?: string | null;
  borradorId?: string;
  alVolver?: () => void;
}
const FormularioCrear = ({
  usuarioId,
  avisoAcceso,
  borradorId,
  alVolver,
}: Props) => {
  const formulario = useFormularioCrear(usuarioId, borradorId, alVolver);
  const {
    imagenSeleccionada,
    guardarRecetaPriv,
    guardando,
    errorGuardando,
    claveFormulario,
    publicacionSinConfirmar,
    publicar,
    publicando,
    bloqueadoBorrador,
    cargaBorrador,
    reintentarCargaBorrador,
  } = formulario;
  const editandoBorrador = borradorId !== undefined;

  return (
    <SafeAreaView style={stylesCrear.pantalla} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={stylesCrear.pantalla}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[
            stylesCrear.contenido,
            editandoBorrador && stylesCrear.contenidoBorrador,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {(editandoBorrador || alVolver) && (
            <View style={stylesCrear.encabezadoBorrador}>
              {alVolver && <BotonVolver variante="blanco" onPress={alVolver} />}
              {editandoBorrador && (
                <Text
                  accessibilityRole="header"
                  style={[stylesCrear.titulo, stylesCrear.tituloBorrador]}
                >
                  Editar borrador
                </Text>
              )}
            </View>
          )}
          {avisoAcceso && (
            <Text
              style={stylesCrear.avisoAcceso}
              accessibilityLiveRegion="polite"
            >
              {avisoAcceso}
            </Text>
          )}

          {cargaBorrador.estado === "cargando" ? (
            <ActivityIndicator accessibilityLabel="Cargando borrador" />
          ) : cargaBorrador.estado === "error" ? (
            <>
              <Text accessibilityRole="alert" style={stylesCrear.avisoAcceso}>
                {cargaBorrador.mensaje}
              </Text>
              <AppButton label="Reintentar" onPress={reintentarCargaBorrador} />
            </>
          ) : (
            <>
              <View
                key={claveFormulario}
                pointerEvents={
                  guardando || publicacionSinConfirmar || bloqueadoBorrador
                    ? "none"
                    : "auto"
                }
              >
                {!editandoBorrador && (
                  <Text style={[stylesCrear.titulo, stylesCrear.tituloCrear]}>
                    Crear Receta
                  </Text>
                )}
              </View>
              <CamposReceta
                campos={formulario}
                fotoVigente={fotoVigente}
                editarIngredientes={editarIngredientes}
              />
              <Botones
                guardarRecetaPri={guardarRecetaPriv}
                guardando={guardando}
                bloqueado={imagenSeleccionada || bloqueadoBorrador}
                error={errorGuardando}
                publicacionSinConfirmar={publicacionSinConfirmar}
                publicar={publicar}
                publicando={publicando}
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default FormularioCrear;
