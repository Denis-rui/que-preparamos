import type { SolicitudResumen } from "@/types/misSolicitudes.type";
import type { QueryClient } from "@tanstack/react-query";

export const INTERVALO_SOLICITUD_PENDIENTE = 60_000;

export const claveHistorialSolicitudes = (usuarioId: number) =>
  ["mis-solicitudes", usuarioId] as const;

export function invalidarConsultasDeRevision(
  cliente: QueryClient,
  usuarioId: number,
  solicitudes: readonly Pick<SolicitudResumen, "id" | "recetaId" | "estado">[],
) {
  const idsSolicitudes = new Set(solicitudes.map(({ id }) => id));
  const recetas = new Set(solicitudes.map(({ recetaId }) => recetaId));
  const aprobadas = new Set(
    solicitudes
      .filter(({ estado }) => estado === "aprobada")
      .map(({ recetaId }) => String(recetaId)),
  );

  void cliente.invalidateQueries({
    queryKey: claveHistorialSolicitudes(usuarioId),
  });
  void cliente.invalidateQueries({
    queryKey: ["mis-solicitudes-detalle", usuarioId],
    predicate: ({ queryKey: [, , id] }) =>
      typeof id === "number" && idsSolicitudes.has(id),
    refetchType: "none",
  });
  void cliente.invalidateQueries({ queryKey: ["mis-recetas", usuarioId] });
  void cliente.invalidateQueries({
    queryKey: ["mis-recetas-detalle", usuarioId],
    predicate: ({ queryKey: [, , id] }) =>
      typeof id === "number" && recetas.has(id),
  });

  if (aprobadas.size > 0) {
    void cliente.invalidateQueries({
      queryKey: ["recetas"],
      predicate: ({ queryKey: [, tipo, id] }) =>
        tipo === "listado" ||
        tipo === "aleatorias" ||
        (tipo === "detalle" && aprobadas.has(String(id))),
    });
  }
}
