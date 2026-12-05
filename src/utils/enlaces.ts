// Debe coincidir con "expo.scheme" de app.json.
// El esquema abre directamente la app instalada, sin pasar por el backend
// ni por una ficha de Google Play.
const ESQUEMA_APP = "quepreparamos";

export function enlaceReceta(id: number | string) {
  return `${ESQUEMA_APP}://receta/${encodeURIComponent(String(id))}`;
}
