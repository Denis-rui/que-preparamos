import type { Href } from "expo-router";

export const arranque: {
  pendiente: boolean;
  // true mientras welcome comprueba la sesión guardada al abrir la app.
  restaurando: boolean;
  // Solicitud a abrir cuando termine la comprobación (aviso tocado con la app cerrada).
  destinoAviso: Href | null;
} = { pendiente: true, restaurando: true, destinoAviso: null };