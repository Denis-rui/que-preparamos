import type { DatosFormularioReceta } from "@/types/formularioRecetas";
import { AxiosError } from "axios";
import { Platform } from "react-native";

export function prepararContenidoReceta(datos: DatosFormularioReceta) {
  if (datos.categoriaId === null || datos.subcategoriaId === null) {
    throw new Error("Selecciona la categoría y la subcategoría.");
  }

  return {
    nombre: datos.nombre.trim(),
    descripcion: datos.descripcion.trim(),
    porciones: Number(datos.porciones),
    tiempo_preparacion: Number(datos.tiempoPreparacion),
    tips: datos.tips.trim() || null,
    categoria_id: datos.categoriaId,
    subcategoria_id: datos.subcategoriaId,

    ingredientes: datos.ingredientes.map((ingrediente, indice) => {
      const cantidad = ingrediente.cantidad.trim().replace(",", ".");

      return {
        ingrediente_id: ingrediente.id,
        cantidad: cantidad === "" ? null : Number(cantidad),
        unidad: ingrediente.unidad.trim() || null,
        notas: ingrediente.notas.trim() || null,
        orden: indice + 1,
      };
    }),

    pasos: datos.pasos.map((paso, indice) => ({
      orden: indice + 1,
      instruccion: paso.instruccion.trim(),
    })),
  };
}

export type ContenidoReceta = ReturnType<typeof prepararContenidoReceta>;

type ImagenReceta = NonNullable<DatosFormularioReceta["imagen"]>;

export async function prepararMultipartReceta(
  contenido: ContenidoReceta & { version?: number },
  imagen: ImagenReceta,
): Promise<FormData> {
  const cuerpo = new FormData();

  for (const [campo, valor] of Object.entries(contenido)) {
    if (valor === null) continue;
    cuerpo.append(
      campo,
      Array.isArray(valor) ? JSON.stringify(valor) : String(valor),
    );
  }

  await adjuntarImagenReceta(cuerpo, imagen);
  return cuerpo;
}

export async function adjuntarImagenReceta(
  cuerpo: FormData,
  imagen: ImagenReceta,
) {
  const tiposPorExtension: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };

  const extensionesPorTipo: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const declarado = (imagen.mimeType || imagen.file?.type || "").toLowerCase();
  const extensionUri = imagen.uri.split("?")[0].split(".").pop()?.toLowerCase();
  const extensionNombre = imagen.fileName?.split(".").pop()?.toLowerCase();

  const tipo =
    declarado === "image/jpg"
      ? "image/jpeg"
      : declarado ||
        tiposPorExtension[extensionUri ?? ""] ||
        tiposPorExtension[extensionNombre ?? ""];

  const extension = extensionesPorTipo[tipo];

  if (!extension) {
    throw new AxiosError(
      "Selecciona una imagen JPG, PNG o WEBP.",
      "IMAGEN_INVALIDA",
    );
  }

  const nombre = "receta." + extension;

  if (Platform.OS === "web") {
    if (imagen.file) {
      cuerpo.append("imagen", imagen.file, nombre);
    } else {
      const respuesta = await fetch(imagen.uri);

      if (!respuesta.ok) {
        throw new AxiosError("No se pudo leer la imagen.", "IMAGEN_INVALIDA");
      }

      cuerpo.append("imagen", await respuesta.blob(), nombre);
    }
  } else {
    const cuerpoNativo = cuerpo as FormData & {
      append(
        campo: string,
        archivo: { uri: string; name: string; type: string },
      ): void;
    };

    cuerpoNativo.append("imagen", {
      uri: imagen.uri,
      name: nombre,
      type: tipo,
    });
  }
}
