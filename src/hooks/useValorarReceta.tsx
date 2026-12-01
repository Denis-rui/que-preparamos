import { eliminarValoracion, guardarValoracion } from "@/api/valoraciones";
import { obtenerMensajeError } from "@/utils/mensajeError";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useValorarReceta(recetaId: string) {
  const clienteQuery = useQueryClient();

  const invalidar = () => clienteQuery.invalidateQueries({queryKey: ["recetas"]});

  const mutacion = useMutation({
    // Si no hay internet, avisamos del error en vez de enviar la valoración después.
    networkMode: "always",
    mutationFn: (puntuacion: number) => guardarValoracion(recetaId, puntuacion),
    // Actualizamos el detalle y las listas para que muestren el nuevo promedio.
    onSuccess: invalidar,
  });

  const mutacionEliminar = useMutation({
    networkMode: "always",
    mutationFn: () => eliminarValoracion(recetaId),
    onSuccess: invalidar,
  });

  return {
    valorar: (puntuacion: number) => {
      mutacionEliminar.reset();
      mutacion.mutate(puntuacion);
    },
    eliminar: () => {
      mutacion.reset();
      mutacionEliminar.mutate();
    },
    guardando: mutacion.isPending,
    eliminando: mutacionEliminar.isPending,
    error: obtenerMensajeError(mutacion.error ?? mutacionEliminar.error),
    reiniciar: () => {
      mutacion.reset();
      mutacionEliminar.reset();
    },
    exito: mutacion.isSuccess,
    eliminado: mutacionEliminar.isSuccess,
  };
}
