import { AppButton } from "@/components/ui/appButton";
import { BotonVolver } from "@/components/ui/botonVolver";
import { TemaFormulario } from "@/constants/theme";
import useAccesoCrear from "@/hooks/useAccesoCrear";
import { styles } from "@/styles/receta.styles";
import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import EstadoListado from "./EstadoListado";

export default function PantallaRecetasCuenta({
  titulo,
  rutaAnterior,
  volverA,
  mensajeInvitado = "Inicia sesión para consultar tus solicitudes.",
  children,
}: {
  titulo: string;
  rutaAnterior: Href;
  volverA: string;
  mensajeInvitado?: string;
  children: (usuarioId: number) => ReactNode;
}) {
  const acceso = useAccesoCrear();

  return (
    <SafeAreaView style={styles.contenedor}>
      <View style={styles.header}>
        <BotonVolver variante="blanco" rutaAlternativa={rutaAnterior} />
        <Text accessibilityRole="header" style={[styles.titulo, s.titulo]}>
          {titulo}
        </Text>
        <View style={s.espacioVolver} />
      </View>

      {acceso.estadoAcceso === "permitido" && acceso.usuarioId !== null ? (
        <View key={acceso.usuarioId} style={{ flex: 1 }}>
          {children(acceso.usuarioId)}
        </View>
      ) : (
        <View style={[styles.estadoContenedorError, { gap: 12 }]}>
          {acceso.estadoAcceso === "comprobado" && (
            <EstadoListado mensaje="Comprobando tu sesión…" cargando />
          )}
          {acceso.estadoAcceso === "error" && (
            <EstadoListado
              mensaje={acceso.mensajeError ?? "No pudimos comprobar tu sesión."}
              reintentar={() => void acceso.comprobarAcceso()}
            />
          )}
          {acceso.estadoAcceso === "invitado" && (
            <>
              <Text style={{ color: TemaFormulario.colores.texto }}>
                {mensajeInvitado}
              </Text>
              <AppButton
                label="Iniciar sesión"
                onPress={() =>
                  router.push({ pathname: "/login", params: { volverA } })
                }
              />
            </>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  titulo: { flex: 1, textAlign: "center", fontSize: 28 },
  espacioVolver: { width: 44 },
});
