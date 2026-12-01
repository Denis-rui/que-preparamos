import { googleDisponible } from "@/utils/googleAuth";
import { lazy, Suspense } from "react";
import { ActivityIndicator, View } from "react-native";

const BotonNativo = lazy(async () => {
  const { GoogleSignInButton } = await import("react-native-nitro-google-signin");
  return { default: GoogleSignInButton };
});

type Props = {
  onPress: () => void;
  deshabilitado: boolean;
  cargando: boolean;
};

export function BotonGoogle({ onPress, deshabilitado, cargando }: Props) {
  if (!googleDisponible) return null;

  return (
    <View style={{ alignItems: "center", minHeight: 48, marginTop: 12 }}>
      <Suspense fallback={<ActivityIndicator />}>
        <BotonNativo
          size="wide"
          colorScheme="light"
          signInBehavior="none"
          onPress={onPress}
          disabled={deshabilitado}
          loading={cargando}
          accessibilityLabel="Continuar con Google"
        />
      </Suspense>
    </View>
  );
}
