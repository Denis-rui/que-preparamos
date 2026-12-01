export interface DetalleSolicitud {
  data: Data;
}

export interface Data {
  id: number;
  receta_id: number;
  receta_nombre: string;
  tipo: string;
  estado: string;
  version_base: number;
  clave_idempotencia: string;
  contenido: Contenido;
  motivo_rechazo: null | string;
  created_at: string | null;
  revisada_en: string | null;
  cancelada_en: string | null;
}

export interface Contenido {
  nombre: string;
  descripcion: string;
  porciones: number;
  tiempo_preparacion: number;
  tips: null | string;
  imagen_url: string;
  categoria: Categoria | null;
  subcategoria: Categoria | null;
  ingredientes: Ingrediente[] | null;
  pasos: Paso[];
}

export interface Categoria {
  id: number;
  nombre: string;
}

export interface Ingrediente {
  ingrediente_id: number;
  nombre: string;
  cantidad: number | null;
  unidad: null | string;
  notas: null | string;
  orden: number;
}

export interface Paso {
  orden: number;
  instruccion: string;
}
