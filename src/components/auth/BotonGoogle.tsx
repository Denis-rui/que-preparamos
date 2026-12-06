import { styles as s } from "@/styles/boton-google.styles";
import { googleDisponible } from "@/utils/googleAuth";
import { Image } from "expo-image";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

type Props = {
  onPress: () => void;
  deshabilitado: boolean;
  cargando: boolean;
};

export function BotonGoogle({ onPress, deshabilitado, cargando }: Props) {
  if (!googleDisponible) return null;

  const bloqueado = deshabilitado || cargando;

  return (
    <View style={s.contenedor}>
      <Pressable
        onPress={onPress}
        disabled={bloqueado}
        accessibilityRole="button"
        accessibilityLabel="Continuar con Google"
        accessibilityState={{
          disabled: bloqueado,
          busy: cargando,
        }}
        style={({ pressed }) => [
          s.boton,
          pressed && s.presionado,
          bloqueado && s.deshabilitado,
        ]}
      >
        {cargando ? (
          <ActivityIndicator size="small" color="#1F1F1F" />
        ) : (
          <Image
            source={require("../../../assets/images/g-logo.png")}
            style={s.logo}
            contentFit="contain"
            accessible={false}
          />
        )}

        <Text style={s.texto}>
          {cargando ? "Iniciando sesión…" : "Continuar con Google"}
        </Text>
      </Pressable>
    </View>
  );
}
