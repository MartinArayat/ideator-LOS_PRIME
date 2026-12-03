"use server";

import { revalidatePath } from "next/cache";
import {
  aplicarCascada,
  cambioLaDefinicion,
  etapasQueSeDesactualizan,
  listarEtapas,
} from "./cascada";
import { etapa1Terminada } from "./cobertura";
import { CAMPOS_EDITABLES, valorParaEstado } from "./edicion";
import { type EstadoProyecto } from "./estado";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";
import { SECCIONES_ETAPA1, type ClaveSeccion } from "./cobertura";

export type EstadoEdicion = {
  error: string | null;
  guardado?: boolean;
  /** Etapas que quedaron pendientes otra vez por este cambio. */
  desactualizadas?: string[];
};

function esSeccionValida(valor: string): valor is ClaveSeccion {
  return SECCIONES_ETAPA1.some((seccion) => seccion.clave === valor);
}

/**
 * Guarda la corrección manual de una sección de la etapa 1.
 * Permite arreglar lo que la IA haya asumido mal sin tener que reconversar.
 */
export async function guardarSeccion(
  _previo: EstadoEdicion,
  formData: FormData,
): Promise<EstadoEdicion> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const seccion = String(formData.get("seccion") ?? "");

  if (!esSeccionValida(seccion)) {
    return { error: "Sección desconocida." };
  }

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };

  const estado = leido.estado;
  const etapa1 = { ...estado.etapa1 };

  for (const campo of CAMPOS_EDITABLES[seccion]) {
    const texto = String(formData.get(campo.campo) ?? "");
    Object.assign(etapa1, { [campo.campo]: valorParaEstado(campo, texto) });
  }

  const conLaEdicion: EstadoProyecto = {
    ...estado,
    etapa1: { ...etapa1, completa: etapa1Terminada(etapa1, estado.bloqueantes) },
  };

  // Las etapas 2 a 5 se derivan de esta definición, así que si cambió dejan
  // de corresponder con ella y hay que volver a mirarlas. Se calcula antes
  // de aplicar la cascada, porque después ya no hay nada aprobado que contar.
  const cambio = cambioLaDefinicion(estado.etapa1, conLaEdicion.etapa1);
  const afectadas = cambio ? etapasQueSeDesactualizan(estado) : [];
  const nuevoEstado = cambio ? aplicarCascada(conLaEdicion) : conLaEdicion;

  const { error } = await guardarSiNadieEscribio(proyectoId, leido.version, {
    estado: nuevoEstado,
  });

  if (error) return { error };

  const titulo = SECCIONES_ETAPA1.find((s) => s.clave === seccion)?.titulo ?? seccion;
  await registrarCambio(proyectoId, ACCIONES.etapa1Editada, { seccion: titulo });

  if (afectadas.length > 0) {
    await registrarCambio(proyectoId, ACCIONES.etapasDesactualizadas, {
      etapas: listarEtapas(afectadas),
    });
  }

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return {
    error: null,
    guardado: true,
    desactualizadas: afectadas.map((etapa) => `${etapa.numero}. ${etapa.titulo}`),
  };
}
