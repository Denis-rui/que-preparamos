import { CategoriaResumen } from "./categorias";
import { IngredienteDetalle, PasoReceta } from "./receta";

export type EstadoSolicitud =
  | "pendiente"
  | "aprobada"
  | "rechazada"
  | "cancelada";
export type TipoSolicitud = "publicacion" | "correccion";
export type FiltroEstadoSolicitud = "todos" | EstadoSolicitud;

export const ESTADOS_SOLICITUD: Record<EstadoSolicitud, string> = {
  pendiente: "En revisión",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
  cancelada: "Cancelada",
};

export const TIPOS_SOLICITUD: Record<TipoSolicitud, string> = {
  publicacion: "Publicación",
  correccion: "Corrección",
};

// Lo que usa la lista de tarjetas (GET /mis-solicitudes) y el cancelar
export interface SolicitudResumen {
  id: number;
  recetaId: number;
  recetaNombre: string;
  tipo: TipoSolicitud;
  estado: EstadoSolicitud;
  versionBase: number;
  claveIdempotencia: string;
  motivoRechazo: string | null;
  creada: Date | null;
  revisada: Date | null;
  cancelada: Date | null;
}

//en el detalle
export interface ContenidoSolicitud {
  nombre: string;
  descripcion: string;
  porciones: number;
  tiempoPreparacion: number;
  tips: string | null;
  imagenUrl: string;
  categoria: CategoriaResumen | null;
  subcategoria: CategoriaResumen | null;
  ingredientes: IngredienteDetalle[];
  pasos: PasoReceta[];
}

// Lo que usa la pantalla de detalle
export interface SolicitudDetalle extends SolicitudResumen {
  contenido: ContenidoSolicitud;
}

// Para manejar la paginación en el listado
export interface PaginaSolicitudes {
  solicitudes: SolicitudResumen[];
  paginaActual: number;
  ultimaPagina: number;
}
