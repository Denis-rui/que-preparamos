import { vincularCuentaGoogle } from "@/api/auth";
import { AppButton } from "@/components/ui/appButton";
import { styles as perfilStyles } from "@/styles/perfil.styles";
import type { UsuarioAuth } from "@/types/auth";
import { obtenerIdTokenGoogle } from "@/utils/googleAuth";
import { useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type Props = {
  onCerrar: () => void;
  onVinculado: (usuario: UsuarioAuth) => void;
};

export function VincularGoogleModal({ onCerrar, onVinculado }: Props) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const enCurso = useRef(false);

  function cerrar() {
    if (!enCurso.current) onCerrar();
  }

  async function vincular() {
    if (enCurso.current || !password) return;

    enCurso.current = true;
    setCargando(true);
    setError("");
    Keyboard.dismiss();

    try {
      const idToken = await obtenerIdTokenGoogle();
      if (!idToken) return;

      const respuesta = await vincularCuentaGoogle(idToken, password);
      setPassword("");
      onVinculado(respuesta.usuario);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : "No pudimos vincular tu cuenta de Google.");
    } finally {
      enCurso.current = false;
      setCargando(false);
    }
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={cerrar}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={perfilStyles.modalOverlay}
      >
        <View style={perfilStyles.noticeModal} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.titulo}>Vincular Google</Text>
          <Text style={perfilStyles.modalMessage}>
            Confirma tu contraseña y elige una cuenta de Google con el mismo correo de tu perfil.
          </Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Contraseña actual"
            placeholder="Contraseña actual"
            value={password}
            onChangeText={(valor) => {
              setPassword(valor);
              setError("");
            }}
            autoCapitalize="none"
            autoComplete="current-password"
            secureTextEntry
            editable={!cargando}
            onSubmitEditing={vincular}
          />
          {!!error && (
            <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          <View style={styles.acciones}>
            <AppButton
              label="Elegir cuenta de Google"
              onPress={vincular}
              loading={cargando}
              loadingLabel="Vinculando…"
              disabled={!password}
            />
            <AppButton
              label="Cancelar"
              variant="secundario"
              onPress={cerrar}
              disabled={cargando}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  titulo: { color: "#512013", fontFamily: "Inter_800ExtraBold", fontSize: 21 },
  input: {
    width: "100%",
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D8C6BB",
    backgroundColor: "#FFFFFF",
    color: "#512013",
    fontFamily: "Inter_400Regular",
    paddingHorizontal: 12,
  },
  acciones: { width: "100%", gap: 10 },
  error: { color: "#8B1E1E", fontFamily: "Inter_600SemiBold", textAlign: "center" },
});
