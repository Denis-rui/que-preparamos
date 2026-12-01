import type { CamposReceta as EstadoCamposReceta } from "@/hooks/useCamposRecetas";
import { ImageSource } from "expo-image";
import ClasificacionReceta from "./clasificacionReceta";
import { FormIngredientes } from "./FormIngredientes";
import { FormInput } from "./FormInput";
import { FotoReceta } from "./FotoReceta";
import { PasosPreparacion } from "./PasosPreparacion";
interface Props {
  campos: EstadoCamposReceta;
  fotoVigente?: ImageSource;
  editarIngredientes?: boolean;
}
const CamposReceta = ({
  campos,
  fotoVigente,
  editarIngredientes = false,
}: Props) => {
  const {
    datos,
    actualizarTexto,
    cambiarCategoria,
    cambiarSubcategoria,
    agregarIngrediente,
    quitarIngrediente,
    actualizarIngrediente,
    agregarPaso,
    actualizarPaso,
    quitarPaso,
    seleccionarImagen,
    quitarImagen,
    imagenSeleccionada,
    errorImagen,
    ingredienteEnEdicion,
    actualizarIngredienteEdicion,
  } = campos;
  return (
    <>
      <FotoReceta
        imagen={datos.imagen}
        fotoVigente={fotoVigente}
        seleccionando={imagenSeleccionada}
        error={errorImagen}
        seleccionarImagen={seleccionarImagen}
        quitarImagen={quitarImagen}
      />
      <FormInput
        etiqueta="Nombre de la receta"
        placeholder="Ejemplo: Arroz con pollo"
        value={datos.nombre}
        onChangeText={(texto) => actualizarTexto("nombre", texto)}
        maxLength={150}
      />

      <FormInput
        etiqueta="Descripcion"
        placeholder="Describre tu prepacion"
        value={datos.descripcion}
        onChangeText={(texto) => actualizarTexto("descripcion", texto)}
        multiline
        maxLength={16000}
      />
      <ClasificacionReceta
        categoriaId={datos.categoriaId}
        subcategoriaId={datos.subcategoriaId}
        onCambiarCategoria={cambiarCategoria}
        onCambiarSubcategoria={cambiarSubcategoria}
      />

      <FormInput
        etiqueta="Porciones"
        placeholder="Ejemplo: 4"
        value={datos.porciones}
        onChangeText={(texto) => actualizarTexto("porciones", texto)}
        keyboardType="number-pad"
        maxLength={5}
      />

      <FormInput
        etiqueta="Tiempo de preparacion"
        placeholder="Ejemplo: 30"
        sufijo="minutos"
        value={datos.tiempoPreparacion}
        onChangeText={(texto) => actualizarTexto("tiempoPreparacion", texto)}
        keyboardType="number-pad"
        maxLength={50}
      />

      <FormIngredientes
        ingredientes={datos.ingredientes}
        agregarIngrediente={agregarIngrediente}
        actualizarIngrediente={
          editarIngredientes ? actualizarIngrediente : undefined
        }
        quitarIngrediente={quitarIngrediente}
        edicion={ingredienteEnEdicion}
        actualizarEdicion={actualizarIngredienteEdicion}
      />
      <PasosPreparacion
        pasos={datos.pasos}
        actualizarPaso={actualizarPaso}
        agregarPaso={agregarPaso}
        quitarPaso={quitarPaso}
      />
      <FormInput
        etiqueta="Tips o consejos (opcional)"
        placeholder="Comparte alguna recomendación para esta receta"
        value={datos.tips}
        onChangeText={(texto) => actualizarTexto("tips", texto)}
        multiline
        maxLength={16000}
      />
    </>
  );
};

export default CamposReceta;
