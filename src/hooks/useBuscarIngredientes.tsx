import { Ingredientes } from "@/types/ingredientes";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { useEffect, useRef, useState } from "react";
import { getIngredientes } from "../api/ingredientes";
import { esFalloDeConexion, useConexion } from "./useConexion";

const MENSAJE_SIN_CONEXION =
  "Sin conexión. Conéctate a internet para buscar ingredientes.";

export const useBuscarIngredientes = (texto: string) => {
  const { sinConexion } = useConexion();
  const [resultados, setResultados] = useState<Ingredientes[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // La última búsqueda falló por la red (no por una respuesta del servidor).
  const [falloConexion, setFalloConexion] = useState(false);
  // Se incrementa para repetir la búsqueda cuando vuelve la conexión.
  const [reintento, setReintento] = useState(0);
  const sinConexionAnterior = useRef(sinConexion);

  // useConexion no bloquea la búsqueda: isInternetReachable puede ser false
  // aunque la API responda (redes sin salida a Google, LAN de desarrollo, VPN).
  // Solo sirve para decidir qué mensaje mostrar y para reintentar al reconectar.
  useEffect(() => {
    if (sinConexionAnterior.current && !sinConexion && falloConexion) {
      setReintento((n) => n + 1);
    }
    sinConexionAnterior.current = sinConexion;
  }, [sinConexion, falloConexion]);

  useEffect(() => {
    if (!texto.trim()) {
      setResultados([]);
      setError(null);
      setFalloConexion(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setFalloConexion(false);
    setResultados([]);
    const controller = new AbortController();

    const temporizador = setTimeout(async () => {
      try {
        const json = await getIngredientes(texto.trim(), controller.signal);
        if (controller.signal.aborted) return;
        setResultados(json.data);
      } catch (err) {
        if (controller.signal.aborted) return;
        setFalloConexion(esFalloDeConexion(err));
        setError(
          obtenerMensajeError(err) ?? "No se pudieron buscar ingredientes.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 400);

    return () => {
      clearTimeout(temporizador);
      controller.abort();
    };
  }, [texto, reintento]);

  return {
    resultados,
    loading,
    // Sin red real: mensaje claro. Con red pero sin servidor, o con otro fallo,
    // se conserva el mensaje de obtenerMensajeError.
    error: error && falloConexion && sinConexion ? MENSAJE_SIN_CONEXION : error,
  };
};