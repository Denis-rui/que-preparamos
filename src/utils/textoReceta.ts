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

const RESUMEN_MAXIMO = 160;

function resumirDescripcion(descripcion: string) {
  const texto = descripcion.replace(/\s+/g, " ").trim();
  if (texto.length <= RESUMEN_MAXIMO) return texto;

  const corte = texto.lastIndexOf(" ", RESUMEN_MAXIMO);
  return `${texto.slice(0, corte > 0 ? corte : RESUMEN_MAXIMO).trimEnd()}…`;
}

export function textoParaCompartirReceta({
  id,
  nombre,
  descripcion,
}: Pick<RecetaDetalle, "id" | "nombre" | "descripcion">) {
  return [
    nombre.trim(),
    resumirDescripcion(descripcion),
    `Ingresa a la app ¿Qué Preparamos? para ver la receta completa:\n${enlaceReceta(id)}`,
  ]
    .filter((parte) => parte !== "")
    .join("\n\n");
}
