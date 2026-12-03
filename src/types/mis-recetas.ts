export type FiltroMisRecetas = "privadas" | "publicadas" | "eliminadas";

export interface EliminacionReceta {
  fecha: Date | null;
  tipo: "autor" | "administracion" | null;
  motivo: string | null;
}

export interface MisRecetas {
  id: number;
  nombre: string;
  imagen_url: string;
  visibilidad: string;
  version: number;
  solicitud_pendiente: SolicitudPendiente | null;
  creada: Date;
  actualizada: Date;
  publicada: Date | null;
  eliminacion: EliminacionReceta | null;
}
export interface SolicitudPendiente {
  id: number;
  tipo: string;
  estado: string;
  solicitudCreada: Date;
}
