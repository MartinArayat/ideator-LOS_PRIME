"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { proponerModeloDeDatos } from "@/lib/ia/etapa2";
import { ErrorIA } from "@/lib/ia/proveedor";
import { bloqueantesPendientes, leerEstado, type EstadoProyecto } from "./estado";
import { etapa1Terminada } from "./cobertura";
import { decisiones } from "./certeza";
import { leerEtapa2, modeloAprobable, type Etapa2 } from "./etapa2";
import { textoAEntidades, textoARelaciones } from "./etapa2-texto";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoEtapa2 = { error: string | null; mensaje?: string };

async function cargarEstado(proyectoId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("estado")
    .eq("id", proyectoId)
    .maybeSingle();

  if (error || !data) return null;
  return { supabase, estado: leerEstado(data.estado) };
}

async function guardar(
  proyectoId: string,
  estado: EstadoProyecto,
  etapa2: Etapa2,
  etapaActual?: number,
) {
  const supabase = await createClient();
  const cambios: Record<string, unknown> = {
    estado: { ...estado, etapa2 },
    actualizado_en: new Date().toISOString(),
  };
  if (etapaActual) cambios.etapa_actual = etapaActual;

  return supabase.from("proyectos").update(cambios).eq("id", proyectoId);
}

/** Pide a la IA una propuesta de modelo a partir de la etapa 1 ya definida. */
export async function proponerModelo(
  _previo: EstadoEtapa2,
  formData: FormData,
): Promise<EstadoEtapa2> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const cargado = await cargarEstado(proyectoId);
  if (!cargado) return { error: "No se pudo cargar el proyecto." };
  const { estado } = cargado;

  // El enunciado pide proponer el modelo recién cuando la definición funcional
  // está suficientemente clara.
  if (!etapa1Terminada(estado.etapa1, estado.bloqueantes)) {
    const pendientes = bloqueantesPendientes(estado);
    return {
      error:
        pendientes.length > 0
          ? "Primero hay que resolver las decisiones bloqueantes de la etapa 1."
          : "La etapa 1 todavía no está completa.",
    };
  }

  let propuesta;
  try {
    propuesta = await proponerModeloDeDatos(estado.etapa1, decisiones(estado));
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudo generar el modelo. ${detalle}` };
  }

  const etapa2: Etapa2 = { ...propuesta, aprobado: false };
  const { error } = await guardar(proyectoId, estado, etapa2, 2);
  if (error) return { error: "No se pudo guardar el modelo propuesto." };

  await registrarCambio(proyectoId, ACCIONES.modeloPropuesto, {
    entidades: etapa2.entidades.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: `Se propusieron ${etapa2.entidades.length} entidades.` };
}

/** Guarda las correcciones del equipo sobre el modelo propuesto. */
export async function guardarModelo(
  _previo: EstadoEtapa2,
  formData: FormData,
): Promise<EstadoEtapa2> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const cargado = await cargarEstado(proyectoId);
  if (!cargado) return { error: "No se pudo cargar el proyecto." };
  const { estado } = cargado;

  const etapa2: Etapa2 = {
    explicacion: String(formData.get("explicacion") ?? "").trim(),
    entidades: textoAEntidades(String(formData.get("entidades") ?? "")),
    relaciones: textoARelaciones(String(formData.get("relaciones") ?? "")),
    // Cualquier cambio invalida la aprobación anterior.
    aprobado: false,
  };

  const { error } = await guardar(proyectoId, estado, etapa2);
  if (error) return { error: "No se pudieron guardar los cambios." };

  await registrarCambio(proyectoId, ACCIONES.modeloEditado, {
    entidades: etapa2.entidades.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: "Modelo actualizado." };
}

/** Aprueba el modelo. Desde ahí es la referencia de las etapas siguientes. */
export async function aprobarModelo(
  _previo: EstadoEtapa2,
  formData: FormData,
): Promise<EstadoEtapa2> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const cargado = await cargarEstado(proyectoId);
  if (!cargado) return { error: "No se pudo cargar el proyecto." };
  const { estado } = cargado;

  const etapa2 = leerEtapa2(estado.etapa2);
  if (!modeloAprobable(etapa2)) {
    return { error: "El modelo tiene inconsistencias que hay que resolver antes de aprobarlo." };
  }

  const { error } = await guardar(proyectoId, estado, { ...etapa2, aprobado: true }, 3);
  if (error) return { error: "No se pudo aprobar el modelo." };

  await registrarCambio(proyectoId, ACCIONES.modeloAprobado, {
    entidades: etapa2.entidades.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: "Modelo aprobado." };
}
