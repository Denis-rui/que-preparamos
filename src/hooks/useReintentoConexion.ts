import { getNetworkStateAsync } from "expo-network";
import { useEffect, useRef, useState } from "react";

export function useReintentoConexion(sinConexion: boolean) {
  const [comprobando, setComprobando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const bloqueado = useRef(false);
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  useEffect(() => {
    if (!sinConexion) setAviso(null);
  }, [sinConexion]);

  async function comprobar() {
    if (bloqueado.current) return false;
    bloqueado.current = true;
    setAviso(null);
    setComprobando(true);
    try {
      // Comprobamos el estado actual y damos tiempo para la respuesta del boton.
      const [red] = await Promise.all([
        getNetworkStateAsync().catch(() => null),
        new Promise<void>((resolver) => setTimeout(resolver, 600)),
      ]);
      if (!montado.current) return false;
      const desconectado = red
        ? red.isConnected === false || red.isInternetReachable === false
        : sinConexion;
      if (desconectado) {
        setAviso(
          "Sigues sin conexión. Activa Wi-Fi o datos móviles y vuelve a intentarlo.",
        );
        return false;
      }
      return true;
    } finally {
      bloqueado.current = false;
      if (montado.current) setComprobando(false);
    }
  }

  return { comprobando, aviso, comprobar };
}
