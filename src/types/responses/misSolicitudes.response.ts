export interface MisSolicitudes {
  data: Datum[];
  links: Links;
  meta: Meta;
}

export interface Datum {
  id: number;
  receta_id: number;
  receta_nombre: string;
  tipo: string;
  estado: string;
  version_base: number;
  clave_idempotencia: string;
  created_at: string | null;
  revisada_en: string | null;
  cancelada_en: string | null;
  motivo_rechazo: null | string;
}

export interface Links {
  first: string;
  last: string;
  prev: null | string;
  next: null | string;
}

export interface Meta {
  current_page: number;
  from: number;
  last_page: number;
  links: string | null;
  path: string;
  per_page: number;
  to: number;
  total: number;
}

export interface Link {
  url: null | string;
  label: string;
  page: number | null;
  active: boolean;
}
