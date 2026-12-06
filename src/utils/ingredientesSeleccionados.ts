// Convierte el parámetro "1,2,3" que viaja entre pantallas en IDs válidos.
export function parsearIdsIngredientes(
  valor: string | string[] | undefined,
): number[] {
  const texto = Array.isArray(valor) ? valor.join(",") : (valor ?? "");
  const ids = texto
    .split(",")
    .map((parte) => Number(parte.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
  return [...new Set(ids)].slice(0, 50);
}
