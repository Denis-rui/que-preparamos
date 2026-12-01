import { iniciarRegistro } from "@/api/auth";
import { VerificacionRegistro } from "@/components/auth/VerificacionRegistro";
import { AppButton } from "@/components/ui/appButton";
import { BotonVolver } from "@/components/ui/botonVolver";
import { getRegisterStyles } from "@/styles/register.styles";
import { guardarCuentaRecordada } from "@/storage/cuentas";
import type { SolicitudRegistro, UsuarioAuth } from "@/types/auth";
import { useMutation } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputInstance,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type FormData = {
  nombre: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type FormErrors = {
  nombre?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
};

export default function Register() {
  const registro = useMutation({
    mutationFn: iniciarRegistro,
    retry: false,
    networkMode: "always",
    // Liberamos los datos de registro al terminar, sin conservar contraseñas.
    gcTime: 0,
  });
  const emailRef = useRef<TextInputInstance | null>(null);
  const passwordRef = useRef<TextInputInstance | null>(null);
  const confirmPasswordRef = useRef<TextInputInstance | null>(null);


  const [formData, setFormData] = useState<FormData>({
    nombre: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [solicitud, setSolicitud] = useState<{
    datos: SolicitudRegistro;
    correo: string;
  } | null>(null);
  const enviando = useRef(false);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const styles = getRegisterStyles(height - insets.top - insets.bottom);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.nombre.trim()) {
      newErrors.nombre = "El nombre es obligatorio";
    }

    if (!formData.email.trim()) {
      newErrors.email = "El email es obligatorio";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Ingresa un email válido";
    }

    if (!formData.password) {
      newErrors.password = "La contraseña es obligatoria";
    } else if (formData.password.length < 12) {
      newErrors.password = "La contraseña debe tener al menos 12 caracteres";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Confirma tu contraseña";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Las contraseñas no coinciden";
    }

    if (!acceptedTerms) {
      newErrors.terms = "Debes aceptar los términos y condiciones";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleToggleTerms = () => {
    setAcceptedTerms((prev) => !prev);
    if (errors.terms) {
      setErrors((prev) => ({ ...prev, terms: undefined }));
    }
  };

  const handleSubmit = async () => {
    if (enviando.current) return;
    setServerError(null);
    if (!validateForm()) return;

    enviando.current = true;
    Keyboard.dismiss();
    const correo = formData.email.trim();
    try {
      const respuesta = await registro.mutateAsync({
        name: formData.nombre.trim(),
        email: correo,
        password: formData.password,
        password_confirmation: formData.confirmPassword,
      });
      setFormData((datos) => ({ ...datos, password: "", confirmPassword: "" }));
      setShowPassword(false);
      setFocusedField(null);
      setSolicitud({ datos: respuesta, correo });
    } catch (error: unknown) {
      setServerError(error instanceof Error ? error.message : "No pudimos iniciar el registro.");
    } finally {
      registro.reset();
      enviando.current = false;
    }
  };

  async function finalizarRegistro(usuario: UsuarioAuth) {
    await guardarCuentaRecordada(usuario).catch(() => undefined);
    router.replace("/login");
  }

  if (solicitud) {
    return (
      <VerificacionRegistro
        solicitudInicial={solicitud.datos}
        correo={solicitud.correo}
        alVolver={() => setSolicitud(null)}
        alConfirmar={finalizarRegistro}
      />
    );
  }

  const getInputStyle = (field: string, hasError: boolean) => [
    styles.inputRow,
    focusedField === field && styles.inputRowFocused,
    hasError && styles.inputRowError,
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <SafeAreaView style={styles.container}>
          <Image
            source={require("../../assets/SVG/adornos/hojas_inferiores.svg")}
            style={styles.bottomLeafLeft}
            contentFit="contain"
            pointerEvents="none"
          />
          <Image
            source={require("../../assets/SVG/adornos/hojas_inferiores.svg")}
            style={styles.bottomLeafRight}
            contentFit="contain"
            pointerEvents="none"
          />

          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.page}>
              <BotonVolver rutaAlternativa="/login" etiqueta="Volver al login" />

              <View style={styles.brand}>
                <View
                  style={styles.logoRow}
                  accessible
                  accessibilityLabel="¿Qué preparamos?"
                >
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
                  <View style={styles.taglineText}>
                    <Text
                      style={styles.taglineFirstLine}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      Buenas comidas,
                    </Text>
                    <Text
                      style={styles.taglineSecondLine}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      mejores momentos
                    </Text>
                  </View>
                  <Image
                    source={require("../../assets/SVG/iconos/corazon_contorno.svg")}
                    style={styles.taglineHeart}
                    contentFit="contain"
                  />
                </View>

                <View style={styles.illustration}>
                  <Image
                    source={require("../../assets/SVG/ilustraciones/chef_elegir_cuenta_con_adornos.svg")}
                    style={styles.chef}
                    contentFit="contain"
                  />
                  <View style={styles.community}>
                    <Text style={styles.communityText}>
                      {"¡Únete\na nuestra\ncomunidad!"}
                    </Text>
                    <Image
                      source={require("../../assets/SVG/iconos/corazon_contorno.svg")}
                      style={styles.communityHeart}
                      contentFit="contain"
                    />
                  </View>
                </View>

                <Text accessibilityRole="header" style={styles.heading}>
                  Crear cuenta
                </Text>
                <Text style={styles.subtitle}>
                  Regístrate para guardar tus recetas y personalizar tu
                  experiencia
                </Text>
              </View>

              <View style={styles.form}>
                <View style={styles.inputGroup}>
                  <View style={getInputStyle("nombre", !!errors.nombre)}>
                    <Image
                      source={require("../../assets/SVG/iconos/usuario_blanco.svg")}
                      style={styles.inputIcon}
                      contentFit="contain"
                    />
                    <TextInput
                      style={styles.inputField}
                      placeholder="Nombre completo"
                      placeholderTextColor="#9D9DA7"
                      value={formData.nombre}
                      onChangeText={(value) =>
                        handleInputChange("nombre", value)
                      }
                      onFocus={() => setFocusedField("nombre")}
                      onBlur={() => setFocusedField(null)}
                      autoCapitalize="words"
                      autoComplete="name"
                      textContentType="name"
                      accessibilityLabel="Nombre completo"
                      returnKeyType="next"
                      onSubmitEditing={() => emailRef.current?.focus()}
                    />
                  </View>
                  {errors.nombre ? (
                    <Text style={styles.errorText}>{errors.nombre}</Text>
                  ) : null}
                </View>

                <View style={styles.inputGroup}>
                  <View style={getInputStyle("email", !!errors.email)}>
                    <Image
                      source={require("../../assets/SVG/iconos/correo_blanco.svg")}
                      style={styles.inputIcon}
                      contentFit="contain"
                    />
                    <TextInput
                      ref={emailRef}
                      style={styles.inputField}
                      placeholder="Correo electrónico"
                      placeholderTextColor="#9D9DA7"
                      value={formData.email}
                      onChangeText={(value) =>
                        handleInputChange("email", value)
                      }
                      onFocus={() => setFocusedField("email")}
                      onBlur={() => setFocusedField(null)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      textContentType="emailAddress"
                      accessibilityLabel="Correo electrónico"
                      returnKeyType="next"
                      onSubmitEditing={() => passwordRef.current?.focus()}
                    />
                  </View>
                  {errors.email ? (
                    <Text style={styles.errorText}>{errors.email}</Text>
                  ) : null}
                </View>

                <View style={styles.inputGroup}>
                  <View style={getInputStyle("password", !!errors.password)}>
                    <Image
                      source={require("../../assets/SVG/iconos/candado_blanco.svg")}
                      style={styles.inputIcon}
                      contentFit="contain"
                    />
                    <TextInput
                      ref={passwordRef}
                      style={styles.inputField}
                      placeholder="Contraseña"
                      placeholderTextColor="#9D9DA7"
                      value={formData.password}
                      onChangeText={(value) =>
                        handleInputChange("password", value)
                      }
                      onFocus={() => setFocusedField("password")}
                      onBlur={() => setFocusedField(null)}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoComplete="new-password"
                      textContentType="newPassword"
                      accessibilityLabel="Contraseña"
                      returnKeyType="next"
                      onSubmitEditing={() =>
                        confirmPasswordRef.current?.focus()
                      }
                    />
                    <Pressable
                      style={styles.passwordToggle}
                      onPress={() => setShowPassword(!showPassword)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                    >
                      <Image
                        source={
                          showPassword
                            ? require("../../assets/SVG/iconos/ojo.svg")
                            : require("../../assets/SVG/iconos/ojo_cerrado.svg")
                        }
                        style={styles.passwordToggleIcon}
                        contentFit="contain"
                      />
                    </Pressable>
                  </View>
                  {errors.password ? (
                    <Text style={styles.errorText}>{errors.password}</Text>
                  ) : null}
                </View>

                <View style={styles.inputGroup}>
                  <View
                    style={getInputStyle(
                      "confirmPassword",
                      !!errors.confirmPassword,
                    )}
                  >
                    <Image
                      source={require("../../assets/SVG/iconos/candado_blanco.svg")}
                      style={styles.inputIcon}
                      contentFit="contain"
                    />
                    <TextInput
                      ref={confirmPasswordRef}
                      style={styles.inputField}
                      placeholder="Confirmar contraseña"
                      placeholderTextColor="#9D9DA7"
                      value={formData.confirmPassword}
                      onChangeText={(value) =>
                        handleInputChange("confirmPassword", value)
                      }
                      onFocus={() => setFocusedField("confirmPassword")}
                      onBlur={() => setFocusedField(null)}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoComplete="new-password"
                      textContentType="newPassword"
                      accessibilityLabel="Confirmar contraseña"
                      returnKeyType="done"
                      onSubmitEditing={Keyboard.dismiss}
                    />
                    <Pressable
                      style={styles.passwordToggle}
                      onPress={() => setShowPassword(!showPassword)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                    >
                      <Image
                        source={
                          showPassword
                            ? require("../../assets/SVG/iconos/ojo.svg")
                            : require("../../assets/SVG/iconos/ojo_cerrado.svg")
                        }
                        style={styles.passwordToggleIcon}
                        contentFit="contain"
                      />
                    </Pressable>
                  </View>
                  {errors.confirmPassword ? (
                    <Text style={styles.errorText}>
                      {errors.confirmPassword}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.termsGroup}>
                  <Pressable
                    style={styles.termsRow}
                    onPress={handleToggleTerms}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: acceptedTerms }}
                    accessibilityLabel="Acepto los términos y condiciones"
                  >
                    <View
                      style={[
                        styles.checkbox,
                        acceptedTerms && styles.checkboxChecked,
                      ]}
                    >
                      {acceptedTerms ? (
                        <Text style={styles.checkmark}>✓</Text>
                      ) : null}
                    </View>
                    <Text style={styles.termsText}>
                      Acepto los{" "}
                      <Text style={styles.termsLink}>
                        términos y condiciones
                      </Text>
                    </Text>
                  </Pressable>
                  {errors.terms ? (
                    <Text style={styles.errorText}>{errors.terms}</Text>
                  ) : null}
                </View>
                {serverError ? (
                  <Text
                    style={[
                      styles.errorText,
                      { textAlign: "center", marginBottom: 15 },
                    ]}
                  >
                    {serverError}
                  </Text>
                ) : null}
                <AppButton
                  label="Registrarme"
                  onPress={handleSubmit}
                  loading={registro.isPending}
                  loadingLabel="Solicitando código..."
                  icon={
                    <Image
                      source={require("../../assets/SVG/iconos/flecha_ingresar.svg")}
                      style={styles.buttonArrow}
                      contentFit="contain"
                    />
                  }
                />

                <Pressable
                  style={({ pressed }) => [
                    styles.footer,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => router.back()}
                  accessibilityRole="button"
                  accessibilityLabel="Ya tengo cuenta, ir a iniciar sesión"
                >
                  <Text style={styles.footerText}>¿Ya tienes una cuenta?</Text>
                  <Text style={styles.footerLink}>Iniciar sesión</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}
