import {
  AuthError,
  reenviarCodigoRegistro,
  verificarCodigoRegistro,
} from "@/api/auth";
import { EncabezadoRecuperacion } from "@/components/auth/EncabezadoRecuperacion";
import { AppButton } from "@/components/ui/appButton";
import { CampoCodigo, crearCodigoVacio } from "@/components/ui/CampoCodigo";
import { getRecuperacionStyles } from "@/styles/recuperacion.styles";
import type { SolicitudRegistro, UsuarioAuth } from "@/types/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";

const ILUSTRACION = require("../../assets/SVG/ilustraciones/chef_favoritos_con_adornos.svg");

type Props = {
  solicitudInicial: SolicitudRegistro;
  correo: string;
  alVolver: () => void;
  alConfirmar: (usuario: UsuarioAuth) => Promise<void>;
};

function segundosHasta(fecha: number, ahora: number): number {
  return Math.max(0, Math.ceil((fecha - ahora) / 1000));
}

export function VerificacionRegistro({ solicitudInicial, correo, alVolver, alConfirmar }: Props) {
  const [solicitud, setSolicitud] = useState(solicitudInicial);
  const [codigo, setCodigo] = useState(crearCodigoVacio);
  const [ahora, setAhora] = useState(Date.now);
  const [error, setError] = useState<string | null>(null);
  const [codigoInvalidado, setCodigoInvalidado] = useState(false);
  const [solicitudCerrada, setSolicitudCerrada] = useState(false);
  const [esperaReenvio, setEsperaReenvio] = useState(0);
  const [esperaVerificacion, setEsperaVerificacion] = useState(0);
  const [operacion, setOperacion] = useState<"verificar" | "reenviar" | null>(null);
  const ocupada = useRef(false);
  const enPantalla = useRef(false);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const styles = getRecuperacionStyles(height - insets.top - insets.bottom);

  useFocusEffect(useCallback(() => {
    enPantalla.current = true;
    const volver = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!ocupada.current) alVolver();
      return true;
    });

    return () => {
      enPantalla.current = false;
      volver.remove();
    };
  }, [alVolver]));

  const solicitudVigente = !solicitudCerrada && ahora < Date.parse(solicitud.solicitud_expira_en);
  const segundosCodigo = codigoInvalidado ? 0 : segundosHasta(Date.parse(solicitud.codigo_expira_en), ahora);
  const segundosReenvio = segundosHasta(Math.max(Date.parse(solicitud.reenviar_en), esperaReenvio), ahora);
  const segundosVerificacion = segundosHasta(esperaVerificacion, ahora);

  useEffect(() => {
    if (!solicitudVigente) return;
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, [solicitudVigente]);

  function manejarError(fallo: unknown, operacionFallida: "verificar" | "reenviar") {
    setError(fallo instanceof Error ? fallo.message : "No pudimos completar la solicitud.");
    if (!(fallo instanceof AuthError)) return;

    if (fallo.status === 410 || fallo.status === 409) {
      setSolicitudCerrada(true);
    }
    if (fallo.codigo === "CODIGO_AGOTADO" || fallo.codigo === "CODIGO_VENCIDO") {
      setCodigoInvalidado(true);
    }
    if (fallo.status === 429 && fallo.retryAfter > 0) {
      const reintentarEn = Date.now() + fallo.retryAfter * 1000;
      if (operacionFallida === "verificar") {
        setEsperaVerificacion(reintentarEn);
      } else {
        setEsperaReenvio(reintentarEn);
      }
    }
  }

  async function verificar() {
    if (ocupada.current || !solicitudVigente || segundosCodigo === 0 || segundosVerificacion > 0) return;
    if (codigo.some((digito) => !digito)) {
      setError("Escribe los 6 dígitos del código.");
      return;
    }

    ocupada.current = true;
    setOperacion("verificar");
    setError(null);
    Keyboard.dismiss();

    try {
      const respuesta = await verificarCodigoRegistro(solicitud.solicitud_id, codigo.join(""));
      if (enPantalla.current) await alConfirmar(respuesta.usuario);
    } catch (fallo) {
      manejarError(fallo, "verificar");
    } finally {
      ocupada.current = false;
      setOperacion(null);
    }
  }

  async function reenviar() {
    if (ocupada.current || !solicitudVigente || segundosReenvio > 0) return;

    ocupada.current = true;
    setOperacion("reenviar");
    setError(null);
    Keyboard.dismiss();

    try {
      const respuesta = await reenviarCodigoRegistro(solicitud.solicitud_id);
      setSolicitud(respuesta);
      setAhora(Date.now());
      setCodigo(crearCodigoVacio());
      setCodigoInvalidado(false);
      setEsperaReenvio(0);
    } catch (fallo) {
      manejarError(fallo, "reenviar");
    } finally {
      ocupada.current = false;
      setOperacion(null);
    }
  }

  const aviso = error ?? (!solicitudVigente ? "La solicitud venció. Vuelve al formulario para registrarte." : null);
  const minutos = Math.floor(segundosCodigo / 60);
  const segundos = String(segundosCodigo % 60).padStart(2, "0");

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.page}>
            <EncabezadoRecuperacion
              ilustracion={ILUSTRACION}
              titulo="Confirma tu correo"
              mensaje={`Ingresa el código de 6 dígitos que enviamos a ${correo}.`}
              mostrarTagline={false}
            />

            <View style={styles.form}>
              <CampoCodigo
                value={codigo}
                onChangeText={setCodigo}
                deshabilitado={operacion !== null || !solicitudVigente || segundosCodigo === 0}
              />

              {aviso && (
                <Text
                  style={[styles.errorText, { textAlign: "center" }]}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  {aviso}
                </Text>
              )}

              {solicitudVigente && (
                <>
                  {!codigoInvalidado && (
                    <View style={styles.temporizadorRow}>
                      <Text style={styles.temporizadorTexto}>
                        {segundosCodigo ? "El código vence en" : "El código venció."}
                      </Text>
                      {segundosCodigo > 0 && (
                        <Text style={styles.temporizadorTiempo}>{minutos}:{segundos}</Text>
                      )}
                    </View>
                  )}
                  <View style={styles.reenvioRow}>
                    <Text style={styles.reenvioTexto}>¿No recibiste el código?</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={reenviar}
                      disabled={operacion !== null || segundosReenvio > 0}
                      hitSlop={6}
                    >
                      <Text style={segundosReenvio > 0 ? styles.reenvioEsperando : styles.reenvioEnlace}>
                        {operacion === "reenviar" ? "Reenviando…" : segundosReenvio > 0
                          ? `Reenviar en ${segundosReenvio}s`
                          : "Reenviar código"}
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>

            <View style={styles.acciones}>
              <AppButton
                label={segundosVerificacion > 0 ? `Verificar en ${segundosVerificacion}s` : "Verificar código"}
                onPress={verificar}
                loading={operacion === "verificar"}
                loadingLabel="Verificando…"
                disabled={operacion === "reenviar" || !solicitudVigente || segundosCodigo === 0 || segundosVerificacion > 0}
              />
              <AppButton
                label={solicitudVigente ? "Cambiar correo" : "Volver al formulario"}
                onPress={alVolver}
                variant="secundario"
                disabled={operacion !== null}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
