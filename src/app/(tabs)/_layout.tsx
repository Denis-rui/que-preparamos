import AppTabs from "@/components/app-tabs";
import { arranque } from "@/config/arranque";
import { Redirect } from "expo-router";
import { useState } from "react";

export default function TabsLayout() {
   // Si la app se abre directo en las pestañas, primero pasa por welcome.
  const [irAWelcome] = useState(arranque.pendiente);

  if (irAWelcome) return <Redirect href="/welcome" />;

  return <AppTabs />;
}
