import { obtenerPerfil } from "@/api/perfil";
import { cerrarSesion } from "@/api/sesion";
import { AppButton } from "@/components/ui/appButton";
import { arranque } from "@/config/arranque";
import { esFalloDeConexion } from "@/hooks/useConexion";
import { obtenerPerfilRecordado, obtenerToken } from "@/storage/token";
import { getWelcomeStyles } from "@/styles/welcome.styles";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { reiniciarNavegacion } from "@/utils/navegacion";
import { isAxiosError } from "axios";
import { Image } from "expo-image";
import { getNetworkStateAsync } from "expo-network";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";

export default function Welcome() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [ocupado, setOcupado] = useState(true);
  const [aviso, setAviso] = useState("");
  const [ajuste, setAjuste] = useState({ clave: "", reduccion: 0 });
  const anchoDisponible = width - insets.left - insets.right;
  const altoDisponible = height - insets.top - insets.bottom;
  const claveVentana = [
    width,
    height,
    fontScale,
    insets.top,
    insets.bottom,
    insets.left,
    insets.right,
  ].join("|");
  const altoVista = useRef({ clave: claveVentana, alto: altoDisponible });
  if (altoVista.current.clave !== claveVentana) {
    altoVista.current = { clave: claveVentana, alto: altoDisponible };
  }
  const claveDiseno = [claveVentana, aviso, ocupado].join("|");
  const reduccion = ajuste.clave === claveDiseno ? ajuste.reduccion : 0;
  const styles = getWelcomeStyles(
    anchoDisponible,
    altoDisponible,
    fontScale,
    reduccion,
  );

  function ajustarContenido(_ancho: number, altoContenido: number) {
    const exceso = Math.max(0, altoContenido - altoVista.current.alto);
    const minimoMascota = Math.min(Math.max(0, anchoDisponible - 40), 100);
    const puedeReducir = styles.mascota.maxWidth > minimoMascota + 1;
    // Reducimos la ilustración antes de recurrir al scroll.
    const nuevaReduccion =
      exceso > 1 && puedeReducir ? reduccion + exceso + 2 : reduccion;
    setAjuste((anterior) =>
      anterior.clave === claveDiseno && anterior.reduccion === nuevaReduccion
        ? anterior
        : { clave: claveDiseno, reduccion: nuevaReduccion },
    );
  }

  useEffect(() => {
    arranque.pendiente = false;
  }, []);

  useEffect(() => {
    let activo = true;

    // Entra a las pestañas y, si venimos de un aviso, abre esa solicitud encima.
    function entrarALaApp() {
      const destino = arranque.destinoAviso;
      arranque.destinoAviso = null;
      if (destino) reiniciarNavegacion("/(tabs)", destino);
      else router.replace("/(tabs)");
    }

    async function restaurarSesion() {
      try {
        const token = await obtenerToken();
        if (!token || !activo) return;
        const red = await getNetworkStateAsync();
        if (red.isConnected === false || red.isInternetReachable === false) {
          // La copia identifica la cuenta local; no autoriza operaciones del servidor.
          if (await obtenerPerfilRecordado()) {
            if (activo && (await obtenerToken()) === token)
              entrarALaApp();
          } else if (activo) {
            setAviso("Conéctate para comprobar esta sesión por primera vez.");
          }
          return;
        }
        // Tener un token guardado no demuestra que siga siendo válido.
        await obtenerPerfil();
        if (activo) entrarALaApp();
      } catch (error) {
        if (esFalloDeConexion(error) && (await obtenerPerfilRecordado())) {
          if (activo) entrarALaApp();
          return;
        }
        // El cliente compartido ya redirige los 401. Los demás errores
        // conservan el token, porque no demuestran que haya vencido.
        if (
          activo &&
          !(isAxiosError(error) && error.response?.status === 401)
        ) {
          setAviso(
            obtenerMensajeError(error) ?? "No pudimos comprobar tu sesión.",
          );
        }
      } finally {
        arranque.restaurando = false;
        arranque.destinoAviso = null;
        if (activo) setOcupado(false);
      }
    }
    void restaurarSesion();
    return () => {
      activo = false;
    };
  }, []);

  async function continuarComoInvitado() {
    if (ocupado) return;
    setOcupado(true);
    setAviso("");
    try {
      // Reutilizamos el cierre: el invitado no debe reutilizar  otra sesión.
      await cerrarSesion();
      router.replace("/(tabs)");
    } catch (error) {
      setAviso(
        obtenerMensajeError(error) ??
          "No pudimos cerrar la sesión anterior.Inténtalo nuevamente.",
      );
    } finally {
      setOcupado(false);
    }
  }
  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContenido}
          showsVerticalScrollIndicator={false}
          bounces={false}
          alwaysBounceVertical={false}
          overScrollMode="never"
          onLayout={(evento) => {
            altoVista.current.alto = evento.nativeEvent.layout.height;
          }}
          onContentSizeChange={ajustarContenido}
        >
          <View style={styles.pagina}>
            <View style={styles.contentWrapper}>
              <View style={styles.brandLockup}>
                <View style={styles.brandHeader}>
                  <Image
                    source={require("../../assets/imagenes/icono_sombrero_chef.png")}
                    style={styles.chefHat}
                    contentFit="contain"
                  />
                  <Image
                    source={require("../../assets/imagenes/titulo.png")}
                    style={styles.titleLogo}
                    contentFit="contain"
                  />
                </View>
                <View style={styles.taglineRow}>
                  <View style={styles.taglineSkew}>
                    <Text style={styles.brandTagline}>
                      Buenas comidas,{"\n"}mejores momentos
                    </Text>
                  </View>
                  <Svg
                    height={44}
                    viewBox="0 0 64 58"
                    width={44}
                    style={styles.taglineHeart}
                  >
                    <Path
                      d="M32 54C28 50 8 36 8 19C8 9 20 5 27 13L32 19L37 13C44 5 56 9 56 19C56 36 36 50 32 54Z"
                      fill="none"
                      stroke="#FF4F0A"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="5"
                    />
                  </Svg>
                </View>
              </View>

              <Image
                source={require("../../assets/imagenes/icono_mascota.png")}
                style={styles.mascota}
                contentFit="contain"
              />

              <View style={styles.copyBlock}>
                <Text style={styles.title}>Tu cocina, tus ideas</Text>
                <Text style={styles.description}>
                  Descubre, guarda y prepara recetas de comidas, postres y
                  cócteles.
                </Text>
              </View>
            </View>

            <View style={styles.buttonsWrapper}>
              {aviso ? <Text accessibilityRole="alert">{aviso}</Text> : null}
              <AppButton
                label="Iniciar sesión"
                loading={ocupado}
                textStyle={styles.textoBoton}
                onPress={() => router.push("/login")}
              />

              <AppButton
                label="Continuar sin cuenta"
                onPress={continuarComoInvitado}
                loading={ocupado}
                variant="secundario"
                textStyle={styles.textoBoton}
              />
            </View>

            <Image
              source={require("../../assets/imagenes/icono_1.png")}
              style={styles.footerIcon}
              contentFit="contain"
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
