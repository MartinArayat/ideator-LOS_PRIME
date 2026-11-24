"use server";

import { revalidatePath } from "next/cache";
import { ErrorIA } from "@/lib/ia/proveedor";
import { revisarEnProfundidad } from "@/lib/ia/revisor";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { ACCIONES } from "./tipos";

export type EstadoRevisor = { error: string | null; mensaje?: string };

/**
 * Lanza el revisor sobre el proyecto y guarda lo que encuentre.
 *
 * Los hallazgos se guardan y no solo se muestran: la revisión tarda y cuesta,
 * y perderla al recargar la página obligaría a pagarla de nuevo.
 *
 * Reemplaza la anterior en vez de acumular. Una revisión vieja habla de una
 * especificación que ya cambió, y mezclarla con la nueva haría imposible
 * saber qué sigue vigente.
 */
export async function revisarEnProfundidadAccion(
  _previo: EstadoRevisor,
  formData: FormData,
): Promise<EstadoRevisor> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  let resultado;
  try {
    resultado = await revisarEnProfundidad(estado);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudo completar la revisión. ${detalle}` };
  }

  const { error } = await guardarSiNadieEscribio(proyectoId, version, {
    estado: {
      ...estado,
      revisionProfunda: {
        hallazgos: resultado.hallazgos,
        generadoEn: new Date().toISOString(),
        modelo: resultado.modelo,
      },
    },
  });

  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.revisionProfunda, {
    hallazgos: resultado.hallazgos.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);

  return {
    error: null,
    mensaje:
      resultado.hallazgos.length === 0
        ? "El revisor no encontró contradicciones entre las etapas."
        : `El revisor anotó ${resultado.hallazgos.length} ${
            resultado.hallazgos.length === 1 ? "contradicción" : "contradicciones"
          }.`,
  };
}
