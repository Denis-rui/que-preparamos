import { IngredienteEnEdicion } from "@/types/borradorReceta";
import {
  DatosFormularioReceta,
  IngredienteFormulario,
  TextosReceta,
} from "@/types/formularioRecetas";
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerOptions,
} from "expo-image-picker";
import { useRef, useState } from "react";

const crearIngredienteEnEdicion = (): IngredienteEnEdicion => ({
  seleccionado: null,
  cantidad: "",
  unidad: "",
  notas: "",
});

export const crearDatosIniciales = (): DatosFormularioReceta => ({
  nombre: "",
  descripcion: "",
  porciones: "",
  tiempoPreparacion: "",
  tips: "",
  categoriaId: null,
  subcategoriaId: null,
  ingredientes: [],
  pasos: [
    { id: 1, instruccion: "" },
    { id: 2, instruccion: "" },
  ],
  imagen: null,
});

const useCamposRecetas = (
  iniciarDatos: () => DatosFormularioReceta = crearDatosIniciales,
) => {
  const [datos, setDatos] = useState(iniciarDatos);
  const siguientePaso = useRef(
    Math.max(0, ...datos.pasos.map((paso) => paso.id)) + 1,
  );

  const [imagenSeleccionada, setImagenSeleccionada] = useState(false);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);

  const selectorImagenAbierto = useRef(false);

  const [claveFormulario, setClaveFormulario] = useState(0);

  const [ingredienteEnEdicion, setIngredienteEnEdicion] =
    useState<IngredienteEnEdicion>(crearIngredienteEnEdicion);

  // FUNCIONES

  const actualizarIngredienteEdicion = (
    cambios: Partial<IngredienteEnEdicion>,
  ) => {
    setIngredienteEnEdicion((actual) => ({
      ...actual,
      ...cambios,
    }));
  };

  const actualizarTexto = (campo: keyof TextosReceta, valor: string) => {
    setDatos((actuales) => ({
      ...actuales,
      [campo]: valor,
    }));
  };

  const seleccionarImagen = async (
    origen: "camara" | "galeria" = "galeria",
  ): Promise<void> => {
    // Evita abrir el selector dos veces si se pulsa rápido.
    if (selectorImagenAbierto.current) return;

    selectorImagenAbierto.current = true;
    setImagenSeleccionada(true);
    setErrorImagen(null);

    try {
      // El permiso se solicita al elegir Tomar foto.
      if (origen === "camara") {
        const permiso = await requestCameraPermissionsAsync();

        if (!permiso.granted) {
          setErrorImagen("Permiso de cámara denegado.");
          return;
        }
      }

      const opciones: ImagePickerOptions = {
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
        allowsEditing: true,
        base64: false,
      };

      const resultado =
        origen === "camara"
          ? await launchCameraAsync({ ...opciones, quality: 0.8 })
          : await launchImageLibraryAsync(opciones);

      // Cancelar deja intacta la foto que el formulario estaba mostrando.
      if (resultado.canceled) return;

      const imagen = resultado.assets[0];

      if (!imagen) {
        setErrorImagen("No se pudo obtener la imagen seleccionada.");
        return;
      }

      const tipo = (imagen.mimeType || imagen.file?.type)?.toLowerCase();
      const tiposPermitidos = [
        "image/jpeg",
        "image/png",
        "image/jpg",
        "image/webp",
      ];

      if (tipo && !tiposPermitidos.includes(tipo)) {
        setErrorImagen("Selecciona una imagen JPG, PNG o WEBP.");
        return;
      }

      const tamanio = imagen.fileSize ?? imagen.file?.size;

      if (tamanio !== undefined && tamanio > 10 * 1024 * 1024) {
        setErrorImagen("La imagen no debe superar los 10 MB.");
        return;
      }

      // La foto nueva entra en el mismo estado que usan Crear y Editar.
      setDatos((actuales) => ({ ...actuales, imagen }));
    } catch {
      setErrorImagen(
        origen === "camara"
          ? "No se pudo abrir la cámara. Inténtalo nuevamente."
          : "No se pudo abrir la galería. Inténtalo nuevamente.",
      );
    } finally {
      // También libera el selector si se cancela o se deniega el permiso.
      selectorImagenAbierto.current = false;
      setImagenSeleccionada(false);
    }
  };

  const quitarImagen = () => {
    setDatos((actuales) => ({
      ...actuales,
      imagen: null,
    }));
    setErrorImagen(null);
  };

  const cambiarCategoria = (idCategoria: number | null) => {
    setDatos((actuales) => {
      if (actuales.categoriaId === idCategoria) {
        return actuales;
      }
      return {
        ...actuales,
        categoriaId: idCategoria,
        subcategoriaId: null,
      };
    });
  };
  const cambiarSubcategoria = (idSubcategoria: number | null) => {
    setDatos((actuales) => ({
      ...actuales,
      subcategoriaId: actuales.categoriaId === null ? null : idSubcategoria,
    }));
  };

  const agregarIngrediente = (ingrediente: IngredienteFormulario) => {
    setDatos((actuales) => {
      if (actuales.ingredientes.some((item) => item.id === ingrediente.id)) {
        return actuales;
      }
      return {
        ...actuales,
        ingredientes: [...actuales.ingredientes, ingrediente],
      };
    });
  };

  const quitarIngrediente = (id: number) => {
    setDatos((actuales) => ({
      ...actuales,
      ingredientes: actuales.ingredientes.filter((item) => item.id !== id),
    }));
  };
  const agregarPaso = () => {
    const id = siguientePaso.current;
    siguientePaso.current += 1;
    setDatos((actuales) => {
      if (actuales.pasos.length >= 500) {
        return actuales;
      }
      return {
        ...actuales,
        pasos: [...actuales.pasos, { id, instruccion: "" }],
      };
    });
  };

  const actualizarPaso = (id: number, instruccion: string) => {
    setDatos((actuales) => ({
      ...actuales,
      pasos: actuales.pasos.map((paso) =>
        paso.id === id ? { ...paso, instruccion } : paso,
      ),
    }));
  };

  const quitarPaso = (id: number) => {
    setDatos((actuales) => {
      if (actuales.pasos.length <= 1) {
        return actuales;
      }

      return {
        ...actuales,
        pasos: actuales.pasos.filter((paso) => paso.id !== id),
      };
    });
  };
  const actualizarIngrediente = (ingrediente: IngredienteFormulario) => {
    setDatos((actuales) => ({
      ...actuales,
      ingredientes: actuales.ingredientes.map((item) =>
        item.id === ingrediente.id ? ingrediente : item,
      ),
    }));
  };

  const reemplazarCampos = (
    nuevo: DatosFormularioReceta,
    ingrediente = crearIngredienteEnEdicion(),
  ) => {
    setDatos(nuevo);
    setIngredienteEnEdicion(ingrediente);
    siguientePaso.current =
      Math.max(0, ...nuevo.pasos.map((paso) => paso.id)) + 1;
    setErrorImagen(null);

    setClaveFormulario((clave) => clave + 1);
  };
  return {
    datos,
    actualizarTexto,
    cambiarCategoria,
    cambiarSubcategoria,
    agregarIngrediente,
    actualizarIngrediente,
    quitarIngrediente,
    agregarPaso,
    actualizarPaso,
    quitarPaso,
    seleccionarImagen,
    quitarImagen,
    imagenSeleccionada,
    errorImagen,
    claveFormulario,
    ingredienteEnEdicion,
    actualizarIngredienteEdicion,
    reemplazarCampos,
  };
};
export default useCamposRecetas;
export type CamposReceta = ReturnType<typeof useCamposRecetas>;
