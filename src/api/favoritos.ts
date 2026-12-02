import { quePreparamos } from "./cliente";

export interface FavoritoRemoto {
  id: number;
  nombre: string;
  visibilidad: "publicada" | "eliminada";
  agregado_en: string | null;
  mensaje?: string;
  imagen_url?: string | null;
}

export async function listarFavoritosCuenta(
  token: string,
): Promise<FavoritoRemoto[]> {
  const favoritos = new Map<number, FavoritoRemoto>();
  let ultimaPagina = 1;
  let total: number | undefined;
  for (let page = 1; page <= ultimaPagina; page++) {
    const { data } = await quePreparamos.get<{
      data: FavoritoRemoto[];
      meta: { current_page: number; last_page: number; total: number };
    }>("/favoritos", {
      autenticar: true,
      tokenEsperado: token,
      params: { page, per_page: 50 },
    });
    if (
      !Array.isArray(data.data) ||
      data.meta?.current_page !== page ||
      !Number.isSafeInteger(data.meta.last_page) ||
      data.meta.last_page < page ||
      !Number.isSafeInteger(data.meta.total) ||
      data.meta.total < 0 ||
      (total !== undefined && total !== data.meta.total)
    ) {
      throw new Error("No pudimos leer la lista completa de favoritos.");
    }
    for (const item of data.data) {
      if (
        !Number.isSafeInteger(item.id) ||
        item.id <= 0 ||
        typeof item.nombre !== "string" ||
        !["publicada", "eliminada"].includes(item.visibilidad)
      ) {
        throw new Error("El servidor devolvió un favorito inválido.");
      }
      favoritos.set(item.id, item);
    }
    ultimaPagina = data.meta.last_page;
    total = data.meta.total;
  }
  if (favoritos.size !== total)
    throw new Error(
      "La lista cambió mientras se descargaba. Vuelve a sincronizar.",
    );
  return [...favoritos.values()];
}

export async function cambiarFavoritoCuenta(
  id: number,
  seleccionado: boolean,
  token: string,
) {
  const config = { autenticar: true, tokenEsperado: token };
  const ruta = `/favoritos/${id}`;
  const respuesta = seleccionado
    ? await quePreparamos.post(ruta, null, config)
    : await quePreparamos.delete(ruta, config);
  if (respuesta.data?.es_favorito !== seleccionado) {
    throw new Error("No pudimos confirmar el cambio de favorito.");
  }
}

export async function obtenerCantidadFavoritos(): Promise<number> {
  // meta.total cuenta toda la colección, no solo la página descargada.
  // Pedimos un solo elemento porque aquí únicamente necesitamos el total.
  const respuesta = await quePreparamos.get("/favoritos", {
    autenticar: true,
    params: {
      page: 1,
      per_page: 1,
    },
  });

  const total = respuesta.data?.meta?.total;
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new Error("No pudimos obtener la cantidad de recetas guardadas.");
  }
  return total;
}
