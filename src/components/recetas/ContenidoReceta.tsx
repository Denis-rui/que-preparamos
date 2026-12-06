import { styles } from "@/styles/receta.styles";
import type { RecetaDetalle } from "@/types/receta";
import { formatearIngrediente } from "@/utils/textoReceta";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

export function ContenidoReceta({
  receta,
  accionPreparacion,
  ingredientesSeleccionados,
}: {
  receta: Pick<RecetaDetalle, "ingredientes" | "pasos" | "tips">;
  accionPreparacion?: ReactNode;
  ingredientesSeleccionados?: ReadonlySet<number>;
}) {
  // Solo comparamos cuando la pantalla anterior envió ingredientes.
  const seleccion =
    ingredientesSeleccionados && ingredientesSeleccionados.size > 0
      ? ingredientesSeleccionados
      : null;
  const faltantes = seleccion
    ? (receta.ingredientes ?? []).filter(
        (ing) => !seleccion.has(ing.ingrediente_id),
      )
    : [];

  // Ambos detalles presentan estos tres campos con los mismos estilos.
  return (
    <>
      <View style={styles.ingredientesCard}>
        <Text style={styles.ingredientesTitulo}>Ingredientes</Text>

        {seleccion ? (
          <View
            style={[
              styles.resumenIngredientes,
              faltantes.length === 0
                ? styles.resumenIngredientesCompleto
                : styles.resumenIngredientesParcial,
            ]}
          >
            <MaterialCommunityIcons
              name={
                faltantes.length === 0
                  ? "check-circle"
                  : "alert-circle-outline"
              }
              size={18}
              color={faltantes.length === 0 ? "#2E7D32" : "#F26A2E"}
            />
            <Text style={styles.resumenIngredientesTexto}>
              {faltantes.length === 0
                ? "¡Tienes todos los ingredientes!"
                : faltantes.length === 1
                  ? "Te falta 1 ingrediente"
                  : `Te faltan ${faltantes.length} ingredientes`}
            </Text>
          </View>
        ) : null}

        <View style={styles.ingredientesGrid}>
          {receta.ingredientes?.map((ing) => {
            const falta = seleccion
              ? !seleccion.has(ing.ingrediente_id)
              : false;
            return (
              <View
                key={ing.ingrediente_id}
                style={styles.ingredienteItem}
                accessible
                accessibilityLabel={`${formatearIngrediente(ing)}${
                  seleccion ? (falta ? ". Te falta" : ". Lo tienes") : ""
                }`}
              >
                {seleccion ? (
                  <MaterialCommunityIcons
                    name={falta ? "alert-circle" : "check-circle"}
                    size={16}
                    color={falta ? "#F26A2E" : "#80B94B"}
                    style={styles.ingredienteIcono}
                  />
                ) : (
                  <View style={styles.ingredienteBullet} />
                )}
                <Text
                  style={[
                    styles.ingredienteTexto,
                    falta && styles.ingredienteTextoFaltante,
                  ]}
                >
                  {formatearIngrediente(ing)}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.preparacionCard}>
        <View style={styles.preparacionHeader}>
          <Text style={styles.preparacionTitulo}>Preparación</Text>
          {accionPreparacion}
        </View>
        {receta.pasos?.map((paso) => (
          <View key={paso.orden} style={styles.pasoFila}>
            <View style={styles.pasoNumero}>
              <Text style={styles.pasoNumeroTexto}>{paso.orden}</Text>
            </View>
            <Text style={styles.pasoTexto}>{paso.instruccion}</Text>
          </View>
        ))}
      </View>

      {/* La sección aparece cuando Laravel devuelve un consejo. */}
      {receta.tips ? (
        <View style={styles.tipsCard}>
          <View style={styles.tipsEncabezado}>
            <MaterialCommunityIcons
              name="lightbulb-on-outline"
              size={22}
              color="#FF4F0A"
            />
            <Text style={styles.tipsTitulo}>Tips del chef</Text>
          </View>
          <Text style={styles.tipsTexto}>{receta.tips}</Text>
        </View>
      ) : null}
    </>
  );
}
