import { styles } from "@/styles/receta.styles";
import type { PasoReceta } from "@/types/receta";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import * as Speech from "expo-speech";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";

function dividirTexto(texto: string) {
  const partes: string[] = [];
  let inicio = 0;

  while (inicio < texto.length) {
    const limite = Math.min(inicio + Speech.maxSpeechInputLength, texto.length);
    const espacio = limite < texto.length ? texto.lastIndexOf(" ", limite) : -1;
    const fin = espacio > inicio ? espacio : limite;

    partes.push(texto.slice(inicio, fin).trim());
    inicio = fin;
  }

  return partes.filter(Boolean);
}

export function BotonLecturaReceta({ pasos }: { pasos: PasoReceta[] }) {
  const [leyendo, setLeyendo] = useState(false);
  const [paso, setPaso] = useState(0);
  const secuencia = useRef(0);
  const activa = useRef(false);
  const enFoco = useRef(true);
  // Evita toques repetidos mientras se corta la lectura para cambiar de paso.
  const cambiando = useRef(false);
  // Parte que se estaba leyendo, para continuar desde ahí al volver a reproducir.
  const posicion = useRef(0);

  // "partes" son los textos a leer; "inicios" marca dónde empieza cada paso.
  const { partes, inicios } = useMemo(() => {
    const partes: string[] = [];
    const inicios: number[] = [];

    for (const { orden, instruccion } of pasos) {
      inicios.push(partes.length);
      // Divide los pasos largos para respetar el límite de Expo Speech.
      partes.push(...dividirTexto("Paso " + orden + ". " + instruccion));
    }

    return { partes, inicios };
  }, [pasos]);

  // Si cambian los pasos, la posición guardada ya no sirve.
  useEffect(() => {
    posicion.current = 0;
    setPaso(0);
  }, [partes]);

  // Calienta el motor de voz para que el primer "play" tarde menos.
  useEffect(() => {
    void Speech.getAvailableVoicesAsync().catch(() => {});
  }, []);

  const detener = useCallback(() => {
    if (!activa.current) return;

    activa.current = false;
    secuencia.current += 1; // Ignora los avisos tardíos de la lectura detenida.
    setLeyendo(false);
    void Speech.stop().catch(() => {});
  }, []);

  // Detiene la lectura incluso si la pantalla sigue montada en el historial.
  useFocusEffect(
    useCallback(() => {
      enFoco.current = true;
      return () => {
        enFoco.current = false;
        detener();
      };
    }, [detener]),
  );

  function iniciar(desde: number) {
    const turno = ++secuencia.current;
    activa.current = true;
    setLeyendo(true);

    function finalizar() {
      if (turno !== secuencia.current) return;
      activa.current = false;
      setLeyendo(false);
    }

    function leer(indice: number) {
      if (turno !== secuencia.current) return;
      if (indice === partes.length) {
        posicion.current = 0; // Terminó: la próxima vez empieza desde el inicio.
        setPaso(0);
        finalizar();
        return;
      }

      posicion.current = indice;
      setPaso(pasoDe(indice));
      Speech.speak(partes[indice], {
        language: "es-ES",
        onDone: () => leer(indice + 1),
        onStopped: finalizar,
        onError: finalizar,
      });
    }

    leer(desde);
  }

  function alternar() {
    if (cambiando.current) return;

    if (activa.current) {
      detener(); // Conserva "posicion" para poder continuar.
      return;
    }

    if (partes.length === 0) return;
    if (posicion.current >= partes.length) posicion.current = 0;

    iniciar(posicion.current);
  }

    function pasoDe(parte: number) {
      let numero = 0;
      inicios.forEach((inicio, i) => {
        if (inicio <= parte) numero = i;
      });
      return numero;
    }

  // Vuelve al paso anterior y sigue leyendo desde ahí hasta el final.
  async function pasoAnterior() {
    if (cambiando.current || partes.length === 0) return;

    cambiando.current = true;
    try {
        const destino = inicios[Math.max(0, pasoDe(posicion.current) - 1)];

      if (activa.current) {
        activa.current = false;
        secuencia.current += 1; // Ignora los avisos de la lectura que se corta.
        await Speech.stop().catch(() => {});
      }

      if (!enFoco.current) return; // El usuario salió de la pantalla mientras tanto.
      iniciar(destino);
    } finally {
      cambiando.current = false;
    }
  }

  const sinPasos = pasos.length === 0;
  const anteriorDeshabilitado = sinPasos || paso === 0;

  return (
    <View style={styles.grupoAudio}>
      <Pressable
        onPress={pasoAnterior}
        disabled={anteriorDeshabilitado}
        accessibilityRole="button"
        accessibilityLabel="Escuchar paso anterior"
        accessibilityState={{ disabled: anteriorDeshabilitado  }}
        style={[styles.botonAudio, anteriorDeshabilitado && styles.botonAudioDeshabilitado,]}
        hitSlop={6}
      >
        <MaterialCommunityIcons name="skip-previous" size={20} color="#FF4F0A" />
      </Pressable>

      <Pressable
        onPress={alternar}
        disabled={sinPasos}
        accessibilityRole="button"
        accessibilityLabel={leyendo ? "Detener lectura" : "Escuchar preparación"}
        accessibilityState={{ disabled: sinPasos }}
        style={styles.botonAudio}
        hitSlop={6}
      >
        <MaterialCommunityIcons
          name={leyendo ? "stop" : "play"}
          size={20}
          color="#FF4F0A"
        />
      </Pressable>
    </View>
  );
}