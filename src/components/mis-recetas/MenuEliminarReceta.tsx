import { TemaFormulario } from "@/constants/theme";
import { MenuView, type MenuComponentRef } from "@expo/ui/community/menu";
import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

export default function MenuEliminarReceta({
  nombre,
  onEliminar,
}: {
  nombre: string;
  onEliminar?: () => void;
}) {
  const menu = useRef<MenuComponentRef>(null);
  const [abierto, setAbierto] = useState(false);
  const etiqueta = `Más opciones de ${nombre}`;
  const icono = <Ionicons name="ellipsis-vertical" size={24} color={colores.texto} />;

  if (!onEliminar || Platform.OS === "web") {
    return (
      <View style={abierto && estilos.menuAbierto}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={etiqueta}
          accessibilityState={{ disabled: !onEliminar, expanded: !!onEliminar && abierto }}
          disabled={!onEliminar}
          onPress={() => setAbierto(!abierto)}
          style={[estilos.boton, !onEliminar && estilos.deshabilitado]}
        >
          {icono}
        </Pressable>
        {onEliminar && abierto && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setAbierto(false);
              onEliminar();
            }}
            style={estilos.opcion}
          >
            <Ionicons name="trash-outline" size={18} color={colores.error} />
            <Text style={estilos.textoOpcion}>Eliminar receta</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const enAndroid = Platform.OS === "android";
  return (
    <MenuView
      ref={menu}
      colorScheme="light"
      actions={[{
        id: "eliminar",
        title: "Eliminar receta",
        image: "trash",
        attributes: { destructive: true },
      }]}
      onPressAction={({ nativeEvent }) => {
        if (nativeEvent.event === "eliminar") onEliminar();
      }}
    >
      <View
        style={estilos.boton}
        accessible={enAndroid ? true : undefined}
        accessibilityRole={enAndroid ? "button" : undefined}
        accessibilityLabel={etiqueta}
        accessibilityActions={enAndroid ? [{ name: "activate" }] : undefined}
        onAccessibilityAction={({ nativeEvent }) => {
          if (enAndroid && nativeEvent.actionName === "activate") menu.current?.show();
        }}
      >
        {icono}
      </View>
    </MenuView>
  );
}

const { colores, fuenteEtiqueta } = TemaFormulario;
const estilos = StyleSheet.create({
  boton: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  deshabilitado: { opacity: 0.55 },
  menuAbierto: { zIndex: 1 },
  opcion: {
    position: "absolute",
    top: 44,
    end: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    width: 158,
    paddingHorizontal: 10,
    backgroundColor: colores.campo,
    borderColor: colores.borde,
    borderWidth: 1,
    borderRadius: 12,
  },
  textoOpcion: { fontFamily: fuenteEtiqueta, color: colores.error, flexShrink: 1 },
});
