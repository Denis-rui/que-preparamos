import { styles } from "@/styles/buscador.styles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, TextInput, View } from "react-native";

interface Props {
  valor: string;
  onChangeText: (texto: string) => void;
  placeholder: string;
  variante?: "compacto" | "amplio";
  onSubmit?: () => void;
}

export function Buscador({ valor, onChangeText, placeholder, variante = "compacto", onSubmit }: Props) {
  const amplio = variante === "amplio";
  return (
    <View style={[styles.contenedor, amplio && styles.amplio]}>
      <MaterialCommunityIcons name="magnify" size={amplio ? 21 : 18} color={amplio ? "#454545" : "#999"} />
      <TextInput
        style={[styles.input, amplio && styles.inputAmplio]}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={amplio ? "#8B8580" : "#999"}
        value={valor}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        maxLength={100}
        returnKeyType="search"
        underlineColorAndroid="transparent"
        cursorColor="#552414"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
      />
      {valor.length > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel="Limpiar búsqueda"
          hitSlop={8} style={styles.limpiar} onPress={() => onChangeText("")}>
          <MaterialCommunityIcons name="close-circle" size={18} color="#8B8580" />
        </Pressable>
      )}
    </View>
  );
}
