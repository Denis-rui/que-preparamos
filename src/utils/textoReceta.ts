import type { IngredienteDetalle, RecetaDetalle } from "@/types/receta";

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
  nombre,
  ingredientes,
  pasos,
}: Pick<RecetaDetalle, "nombre" | "ingredientes" | "pasos">) {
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
    "Mira más recetas en la app ¿Qué Preparamos?",
  ].join("\n\n");
}
