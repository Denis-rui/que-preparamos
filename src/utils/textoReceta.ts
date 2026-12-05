import type { IngredienteDetalle, RecetaDetalle } from "@/types/receta";
import { enlaceReceta } from "@/utils/enlaces";

export function formatearIngrediente({
  cantidad,
  unidad,
  nombre,
  notas,
}: IngredienteDetalle) {
  const ingrediente = [cantidad, unidad, nombre]
    .filter((parte) => parte != null && parte !== "")
    .join(" ");

  return notas ? `${ingrediente} (${notas})` : ingrediente;
}

export function textoParaCompartirReceta({
  id,
  nombre,
  ingredientes,
  pasos,
}: Pick<RecetaDetalle, "id" | "nombre" | "ingredientes" | "pasos">) {
  const listaIngredientes = ingredientes.map(
    (ingrediente) => `• ${formatearIngrediente(ingrediente)}`,
  );
  const listaPasos = pasos.map(
    ({ orden, instruccion }) => `${orden}. ${instruccion}`,
  );

  return [
    nombre,
    ["Ingredientes:", ...listaIngredientes].join("\n"),
    ["Preparación:", ...listaPasos].join("\n"),
    `Abre esta receta en la app ¿Qué Preparamos?:\n${enlaceReceta(id)}`,
  ].join("\n\n");
}
