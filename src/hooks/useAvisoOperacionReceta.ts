import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export interface AvisoOperacionReceta {
  tipo: "exito" | "informacion" | "error";
  mensaje: string;
}

export type IniciarAvisoReceta = () => (aviso: AvisoOperacionReceta) => void;

const DURACION_AVISO_EXITO = 5000;

export function useAvisoOperacionReceta() {
  const [aviso, setAviso] = useState<AvisoOperacionReceta | null>(null);
  const operacionVigente = useRef(0);

  const cerrarAviso = useCallback(() => {
    operacionVigente.current += 1;
    setAviso(null);
  }, []);

  useFocusEffect(useCallback(() => cerrarAviso, [cerrarAviso]));

  useEffect(() => {
    if (aviso?.tipo !== "exito") return;
    const temporizador = setTimeout(() => {
      setAviso((visible) => (visible === aviso ? null : visible));
    }, DURACION_AVISO_EXITO);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  const iniciarAviso: IniciarAvisoReceta = () => {
    cerrarAviso();
    const operacion = operacionVigente.current;
    return (resultado) => {
      if (operacionVigente.current === operacion) setAviso(resultado);
    };
  };

  return { aviso, iniciarAviso, cerrarAviso };
}
