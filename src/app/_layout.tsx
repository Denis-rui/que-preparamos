import "@/config/conectividad-query";
import { Coiny_400Regular } from "@expo-google-fonts/coiny";
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";

import { Kavoon_400Regular } from "@expo-google-fonts/kavoon";
import { Lobster_400Regular } from "@expo-google-fonts/lobster";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";
import { useColorScheme } from "react-native";

import { ProtectorSalidaProvider } from "@/components/crear/protectorSalida";
import { AvisoFavoritosProvider } from "@/components/recetas/AvisoFavoritos";
import { arranque } from "@/config/arranque";
import { clienteQuery } from "@/config/cliente-query";
import { useComprobarReconexion } from "@/hooks/useComprobarReconexion";
import { useNotificacionesPush } from "@/hooks/useNotificacionesPush";
import { useSincronizarFavoritos } from "@/hooks/useSincronizarFavoritos";
import { QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useComprobarReconexion();
  const colorScheme = useColorScheme();
  const pathname = usePathname();
  const [hasLayout, setHasLayout] = useState(false);
  const splashHidden = useRef(false);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Coiny_400Regular,
    Inter_800ExtraBold,
    Lobster_400Regular,
    Kavoon_400Regular,
  });

  const esperandoBienvenida = pathname === "/" && arranque.pendiente;

  useEffect(() => {
    if (!hasLayout || esperandoBienvenida || splashHidden.current) return;

    splashHidden.current = true;
    SplashScreen.hide();
  }, [esperandoBienvenida, hasLayout]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={() => setHasLayout(true)}>
      <SafeAreaProvider>
        <QueryClientProvider client={clienteQuery}>
          <ThemeProvider
            value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
          >
            <ProtectorSalidaProvider>
              <AvisoFavoritosProvider>
                <Stack
                  // initialRouteName="(auth)"
                  screenOptions={{ headerShown: false }}
                >
                  <Stack.Screen name="(auth)" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="recomendaciones" />
                  <Stack.Screen name="receta/[id]" />
                  <Stack.Screen name="mis-recetas/index" />
                  <Stack.Screen name="mis-recetas/eliminadas" />
                  <Stack.Screen name="mis-recetas/[id]" />
                  <Stack.Screen name="mis-recetas/borrador/[id]" />
                  <Stack.Screen name="mis-recetas/editar/[id]" />
                  <Stack.Screen name="mis-solicitudes/index" />
                  <Stack.Screen name="mis-solicitudes/[id]" />
                </Stack>
                <NotificacionesPush />
              </AvisoFavoritosProvider>
            </ProtectorSalidaProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function SincronizacionFavoritos() {
  useSincronizarFavoritos();
  return null;
}

function NotificacionesPush() {
  useNotificacionesPush();
  return null;
}
