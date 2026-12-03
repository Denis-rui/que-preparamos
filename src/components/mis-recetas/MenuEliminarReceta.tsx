import { TemaFormulario } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, type ComponentRef, type RefObject } from "react";
import {
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

export type AnclajeMenuReceta = {
  centroX: number;
  arriba: number;
  abajo: number;
  anchoLista: number;
  altoLista: number;
};

export function BotonMenuReceta({
  nombre,
  lista,
  abierto,
  onAbrir,
}: {
  nombre: string;
  lista: RefObject<ComponentRef<typeof View> | null>;
  abierto: boolean;
  onAbrir?: (anclaje: AnclajeMenuReceta) => void;
}) {
  const boton = useRef<ComponentRef<typeof Pressable>>(null);

  function abrirMenu() {
    if (!onAbrir) return;
    lista.current?.measureInWindow((xLista, yLista, anchoLista, altoLista) => {
      boton.current?.measureInWindow((x, y, ancho, alto) => {
        if (!anchoLista || !altoLista || !ancho || !alto) return;
        onAbrir({
          centroX: x - xLista + ancho / 2,
          arriba: y - yLista,
          abajo: y - yLista + alto,
          anchoLista,
          altoLista,
        });
      });
    });
  }

  return (
    <Pressable
      ref={boton}
      accessibilityRole="button"
      accessibilityLabel={`Más opciones de ${nombre}`}
      accessibilityState={{ disabled: !onAbrir, expanded: abierto }}
      disabled={!onAbrir}
      onPress={abrirMenu}
      style={({ pressed }) => [
        estilos.boton,
        pressed && estilos.botonPresionado,
        !onAbrir && estilos.deshabilitado,
      ]}
    >
      <Ionicons name="ellipsis-vertical" size={24} color={colores.texto} />
    </Pressable>
  );
}

export default function MenuEliminarReceta({
  anclaje,
  onCerrar,
  onEliminar,
}: {
  anclaje: AnclajeMenuReceta;
  onCerrar: () => void;
  onEliminar: () => void;
}) {
  const { fontScale } = useWindowDimensions();

  useEffect(() => {
    const suscripcion = BackHandler.addEventListener("hardwareBackPress", () => {
      onCerrar();
      return true;
    });
    return () => suscripcion.remove();
  }, [onCerrar]);

  const { centroX, arriba, abajo, anchoLista, altoLista } = anclaje;
  const margen = 8;
  const separacion = 6;
  const ancho = Math.min(184 * Math.max(1, fontScale), anchoLista - margen * 2);
  const izquierda = Math.min(
    Math.max(margen, centroX + 24 - ancho),
    anchoLista - ancho - margen,
  );
  const altoEstimado = Math.max(52, 20 * fontScale + 22);
  const mostrarArriba =
    abajo + separacion + altoEstimado > altoLista && arriba > altoLista - abajo;

  return (
    <View style={estilos.capa} accessibilityViewIsModal>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar opciones de la receta"
        onPress={onCerrar}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          estilos.menu,
          { width: ancho, left: izquierda },
          mostrarArriba
            ? { bottom: altoLista - arriba + separacion }
            : { top: abajo + separacion },
        ]}
        onAccessibilityEscape={onCerrar}
      >
        <View
          pointerEvents="none"
          style={[
            estilos.punta,
            { left: Math.max(12, Math.min(centroX - izquierda - 7, ancho - 26)) },
            mostrarArriba ? estilos.puntaAbajo : estilos.puntaArriba,
          ]}
        />
        <Pressable
          accessibilityRole="button"
          onPress={onEliminar}
          style={({ pressed }) => [
            estilos.opcion,
            pressed && estilos.opcionPresionada,
          ]}
        >
          <Ionicons name="trash-outline" size={23} color={colores.error} />
          <Text style={estilos.textoOpcion}>Eliminar receta</Text>
        </Pressable>
      </View>
    </View>
  );
}

const { colores, fuenteEtiqueta } = TemaFormulario;
const estilos = StyleSheet.create({
  boton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  botonPresionado: { backgroundColor: "#FFF0E5" },
  deshabilitado: { opacity: 0.55 },
  capa: { ...StyleSheet.absoluteFill, zIndex: 1 },
  menu: {
    position: "absolute",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.campo,
    boxShadow: "0 5px 14px rgba(85, 36, 20, 0.18)",
  },
  punta: {
    position: "absolute",
    width: 14,
    height: 14,
    backgroundColor: colores.campo,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colores.borde,
  },
  puntaArriba: { top: -8, transform: [{ rotate: "45deg" }] },
  puntaAbajo: { bottom: -8, transform: [{ rotate: "225deg" }] },
  opcion: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  opcionPresionada: { backgroundColor: "#FFF3F1" },
  textoOpcion: {
    flexShrink: 1,
    fontFamily: fuenteEtiqueta,
    fontSize: 14,
    lineHeight: 20,
    color: colores.texto,
  },
});
