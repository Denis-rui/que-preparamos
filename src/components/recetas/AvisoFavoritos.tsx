import { AppButton } from "@/components/ui/appButton";
import { styles as s } from "@/styles/aviso-favoritos.styles";
import { Ionicons } from "@expo/vector-icons";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ContextoAviso = createContext<((mensaje: string) => void) | null>(null);

export function AvisoFavoritosProvider({ children }: { children: ReactNode }) {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const mostrar = useCallback((aviso: string) => {
    // Si ya hay un aviso abierto, no apilamos otro.
    setMensaje((actual) => actual ?? aviso);
  }, []);
  const cerrar = () => setMensaje(null);

  return (
    <ContextoAviso.Provider value={mostrar}>
      {children}
      <Modal visible={mensaje !== null} transparent animationType="fade" onRequestClose={cerrar}>
        <SafeAreaView style={s.fondo}>
          <View style={s.modal} accessibilityViewIsModal>
            <ScrollView contentContainerStyle={s.contenido} style={s.scroll} bounces={false}>
              <Pressable onPress={cerrar} style={s.cerrar} hitSlop={10}
                accessibilityRole="button" accessibilityLabel="Cerrar aviso">
                <Ionicons name="close" size={24} color="#756B64" />
              </Pressable>
              <View style={s.icono}>
                <Ionicons name="heart-dislike-outline" size={30} color="#FF5008" />
              </View>
              <Text style={s.titulo} accessibilityRole="header">No pudimos actualizar tus favoritos</Text>
              <Text style={s.mensaje} accessibilityRole="alert">{mensaje}</Text>
              <AppButton label="Entendido" onPress={cerrar} />
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </ContextoAviso.Provider>
  );
}

export function useAvisoFavoritos() {
  const mostrar = useContext(ContextoAviso);
  if (!mostrar) throw new Error("Falta el proveedor de avisos de favoritos.");
  return mostrar;
}
