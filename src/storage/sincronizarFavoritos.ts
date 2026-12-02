import { cambiarFavoritoCuenta, listarFavoritosCuenta } from "@/api/favoritos";
import { getRecetaPorId } from "@/api/recetas";
import { isAxiosError } from "axios";
import {
  actualizarEstadoFavoritos,
  borrarImagenesSinReferencias,
  comprobarLista,
  type FavoritoLocal,
  type ListaFavoritos,
} from "./favoritos";
import {
  borrarImagenFavorito,
  descargarImagenFavorito,
} from "./imagenFavorito";

export interface ResultadoSincronizacion {
  pendientes: number;
  descargasPendientes: number;
  soloLocales: number;
  sincronizadoEn: string;
}

const enCurso = new Map<string, Promise<ResultadoSincronizacion>>();

export function sincronizarFavoritos(
  lista: ListaFavoritos,
  notificar?: (items: FavoritoLocal[]) => void,
) {
  const clave = JSON.stringify([lista.clave, lista.token]);
  const existente = enCurso.get(clave);
  if (existente) return existente;
  const tarea = sincronizar(lista, notificar).finally(() =>
    enCurso.delete(clave),
  );
  enCurso.set(clave, tarea);
  return tarea;
}

async function sincronizar(
  lista: ListaFavoritos,
  notificar?: (items: FavoritoLocal[]) => void,
): Promise<ResultadoSincronizacion> {
  if (!lista.token)
    throw new Error("Inicia sesión para sincronizar tus favoritos.");
  // Guardamos la lista antigua con el nuevo formato antes de sincronizar.
  const inicial = await actualizarEstadoFavoritos(lista, () => {});
  let remotos = await listarFavoritosCuenta(lista.token);
  const conocidos = new Map(remotos.map((item) => [item.id, item.visibilidad]));
  let cambioServidor = false;
  for (const [id, cambio] of Object.entries(inicial.cambios)) {
    await comprobarLista(lista);
    try {
      if (!cambio.seleccionado || conocidos.get(Number(id)) !== "eliminada") {
        await cambiarFavoritoCuenta(
          Number(id),
          cambio.seleccionado,
          lista.token,
        );
        cambioServidor = true;
      }
    } catch (error) {
      // Si una receta no se puede guardar, seguimos con las demás.
      if (
        isAxiosError(error) &&
        [404, 422].includes(error.response?.status ?? 0)
      )
        continue;
      throw error;
    }
    await actualizarEstadoFavoritos(lista, (estado) => {
      // Si el usuario cambió otra vez el corazón, dejamos ese cambio pendiente.
      if (estado.cambios[id]?.revision === cambio.revision)
        delete estado.cambios[id];
    });
  }
  if (cambioServidor) remotos = await listarFavoritosCuenta(lista.token);
  const imagenesAnteriores: string[] = [];
  const sincronizadoEn = new Date().toISOString();
  const combinado = await actualizarEstadoFavoritos(lista, (estado) => {
    const actuales = new Map(estado.items.map((item) => [item.id, item]));
    const items = new Map<number, FavoritoLocal>();
    for (const remoto of remotos) {
      const anterior = actuales.get(remoto.id);
      items.set(
        remoto.id,
        remoto.visibilidad === "eliminada"
          ? {
              id: remoto.id,
              nombre: remoto.nombre,
              guardadoEn:
                remoto.agregado_en ?? anterior?.guardadoEn ?? sincronizadoEn,
              receta: null,
              aviso: remoto.mensaje ?? "Esta receta fue eliminada.",
            }
          : {
              ...anterior,
              id: remoto.id,
              nombre: remoto.nombre,
              guardadoEn:
                remoto.agregado_en ?? anterior?.guardadoEn ?? sincronizadoEn,
              receta: anterior?.receta ?? null,
              pendienteDescarga: !anterior?.receta,
              imagenRemota: remoto.imagen_url,
              soloLocal: false,
              aviso: undefined,
            },
      );
    }
    for (const item of estado.items) {
      if (item.soloLocal && !items.has(item.id)) items.set(item.id, item);
      if (item.receta?.imagen_url)
        imagenesAnteriores.push(item.receta.imagen_url);
    }
    for (const [id, cambio] of Object.entries(estado.cambios)) {
      const item = actuales.get(Number(id));
      if (cambio.seleccionado && item) items.set(item.id, item);
      else if (!cambio.seleccionado) items.delete(Number(id));
    }
    estado.items = [...items.values()];
    estado.sincronizadoEn = sincronizadoEn;
  });
  notificar?.(combinado.items);
  await borrarImagenesSinReferencias(imagenesAnteriores).catch(() => undefined);

  // Descargamos las recetas y fotos que faltan para usarlas sin internet.
  for (const item of combinado.items) {
    if (!item.pendienteDescarga && !item.imagenPendiente) continue;
    await comprobarLista(lista);
    let imagen: string | null = null;
    try {
      const detalle = item.receta ?? (await getRecetaPorId(item.id));
      const url = item.imagenRemota ?? detalle.imagen_url;
      let imagenPendiente = false;
      if (url) {
        try {
          imagen = await descargarImagenFavorito(url);
        } catch {
          imagenPendiente = true;
        }
      }
      let conservada = false;
      const actualizado = await actualizarEstadoFavoritos(lista, (estado) => {
        const actual = estado.items.find((actual) => actual.id === item.id);
        if (!actual || (!actual.pendienteDescarga && !actual.imagenPendiente))
          return;
        actual.receta = { ...detalle, imagen_url: imagen };
        actual.pendienteDescarga = false;
        actual.imagenPendiente = imagenPendiente;
        actual.imagenRemota = url;
        conservada = true;
      });
      notificar?.(actualizado.items);
      if (imagen && !conservada)
        await borrarImagenFavorito(imagen).catch(() => undefined);
    } catch (error) {
      if (imagen) await borrarImagenFavorito(imagen).catch(() => undefined);
      await comprobarLista(lista);
      // Si falla la descarga, el favorito sigue en la lista.
      if (isAxiosError(error) && error.response?.status === 401) throw error;
      if (isAxiosError(error) && !error.response) break;
    }
  }
  const final = await actualizarEstadoFavoritos(lista, () => {});
  return {
    pendientes: Object.keys(final.cambios).length,
    descargasPendientes: final.items.filter(
      (item) => item.pendienteDescarga || item.imagenPendiente,
    ).length,
    soloLocales: final.items.filter((item) => item.soloLocal).length,
    sincronizadoEn,
  };
}
