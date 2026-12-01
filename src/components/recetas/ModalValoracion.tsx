import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Alert, Modal, Pressable, Text, View } from "react-native";
import { styles } from "../../styles/modalValoracion.styles";
import { IconoGorroChef } from "./IconoGorroChef";

type Props = {
  visible: boolean;
  editando?: boolean;
  puntuacionActual?: number | null;
  guardando?: boolean;
  eliminando?:boolean;
  exito?: boolean;
  eliminado?: boolean;
  error?: string | null;
  onClose: () => void;
  onCalificar: (puntaje: number) => void;
  onEliminar?: ()=> void;
};

export default function ModalValoracion({
  visible,
  editando = false,
  puntuacionActual = null,
  guardando = false,
  eliminando = false,
  exito = false,
  eliminado = false,
  error = null,
  onClose,
  onCalificar,
  onEliminar,
}: Props) {
  const [seleccion, setSeleccion] = useState(0);

  useEffect(() => {
    setSeleccion(visible ? (puntuacionActual ?? 0): 0);
  }, [visible, puntuacionActual]);

  const sinCambios = editando && seleccion === puntuacionActual;
  const ocupado = guardando || eliminando;
  const deshabilitado = seleccion === 0 || ocupado || sinCambios;
  const mostrarGracias = exito || eliminado;

  const confirmarEliminar = () =>{
    Alert.alert(
      "Eliminar calificación",
      "¿Seguro que quieres eliminar tu calificación? esta acción no se puede deshacer.",
      [
        {text: "Cancelar", style: "cancel"},
        {
          text: "Eliminar",
          style:"destructive",
          onPress: ()=>onEliminar?.(),
        },
      ],
      {cancelable: true},
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.fondo}>
        <View style={styles.card}>
          {mostrarGracias ? (
            <>
              <View style={styles.iconoGracias}>
                <IconoGorroChef lleno={!eliminado} size={72} />
              </View>

              <Text style={[styles.titulo, styles.tituloGracias]}>
                {eliminado ? "Calificación eliminada" : editando ? "¡Calificación actualizada!" : "¡Gracias por tu calificación!"}
              </Text>

              <Text style={styles.mensajeGracias}>
                {
                  eliminado ? "Ya no tienes una calificación en esta receta. Puedes volver a calificarla cuando quieras."
                    : "Tu opinión ayuda a que esta receta tenga más posibilidades de aparecer a otras personas."
                }
              </Text>

              <Pressable onPress={onClose} style={styles.boton}>
                <Text style={styles.botonTexto}>Aceptar</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable onPress={onClose} style={styles.cerrar} hitSlop={10}>
                <MaterialCommunityIcons name="close" size={28} color="#756B64" />
              </Pressable>

              <Text style={styles.titulo}>{editando ? "Edita tu calificación" : "Califica esta receta"}</Text>

              <View style={styles.gorros}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Pressable
                    key={i}
                    onPress={() => setSeleccion(i)}
                    disabled={ocupado}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Calificar con ${i} de 5 gorros`}
                  >
                    <IconoGorroChef lleno={i <= seleccion} size={44} />
                  </Pressable>
                ))}
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable
                onPress={() => onCalificar(seleccion)}
                disabled={deshabilitado}
                style={[styles.boton, deshabilitado && styles.botonDeshabilitado]}
              >
                <Text style={styles.botonTexto}>
                  {guardando ? "Guardando..." : editando ? "Actualizar" : "Calificar"}
                </Text>
              </Pressable>

              {editando ? (
                <Pressable
                  onPress={confirmarEliminar}
                  disabled = {ocupado}
                  hitSlop={8}
                  style = {[
                    styles.botonEliminar,
                    ocupado && styles.botonDeshabilitado,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar calificación"
                  accessibilityState={{disabled: ocupado}}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={18} color="#C0392B"/>
                  <Text style={styles.botonEliminarTexto}>
                    {eliminando ? "Eliminando..." : "Eliminar calificación"}
                  </Text>
                </Pressable>
              ): null}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}