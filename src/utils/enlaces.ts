// El backend publica una página HTTPS por receta. Si la app está instalada,
// los App Links abren el detalle; si no, la página muestra la receta y un
// botón que la abre con el esquema propio.
// El sitio público comparte host con la API: https://dominio/api/v1 -> https://dominio
const URL_API = process.env.EXPO_PUBLIC_URL_API ?? "";
const SITIO_PUBLICO = URL_API.replace(/\/api\/v1\/?$/i, "").replace(/\/$/, "");

export function enlaceReceta(id: number | string) {
  return `${SITIO_PUBLICO}/receta/${encodeURIComponent(String(id))}`;
}
