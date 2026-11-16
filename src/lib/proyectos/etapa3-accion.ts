"use server";

import { revalidatePath } from "next/cache";
import { proponerEndpoints } from "@/lib/ia/etapa3";
import { ErrorIA } from "@/lib/ia/proveedor";
import { type EstadoProyecto } from "./estado";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { leerEtapa2 } from "./etapa2";
import { apiAprobable, leerEtapa3, type Etapa3 } from "./etapa3";
import { combinarEndpoints, endpointsDelModelo } from "./etapa3-crud";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoEtapa3 = { error: string | null; mensaje?: string };



async function guardar(
  proyectoId: string,
  version: string | null,
  estado: EstadoProyecto,
  etapa3: Etapa3,
  etapa?: number,
) {
  const cambios: Record<string, unknown> = { estado: { ...estado, etapa3 } };
  if (etapa) cambios.etapa_actual = etapa;
  return guardarSiNadieEscribio(proyectoId, version, cambios);
}

/**
 * Genera la especificación de la API.
 * El CRUD se deriva del modelo aprobado y la IA agrega lo propio del negocio.
 */
export async function generarApi(
  _previo: EstadoEtapa3,
  formData: FormData,
): Promise<EstadoEtapa3> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const etapa2 = leerEtapa2(estado.etapa2);
  if (!etapa2.aprobado) {
    return { error: "Primero hay que aprobar el modelo de datos." };
  }

  const base = endpointsDelModelo(etapa2);

  let extras: Awaited<ReturnType<typeof proponerEndpoints>> = { endpoints: [], notas: "" };
  let aviso = "";
  try {
    extras = await proponerEndpoints(estado.etapa1, etapa2);
  } catch (error) {
    // El CRUD ya está derivado del modelo: se guarda igual y se avisa.
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    aviso = ` No se pudieron agregar los endpoints de negocio: ${detalle}`;
  }

  const etapa3: Etapa3 = {
    endpoints: combinarEndpoints(base, extras.endpoints),
    notas: extras.notas,
    aprobado: false,
  };

  const { error } = await guardar(proyectoId, version, estado, etapa3, 3);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.apiGenerada, {
    endpoints: etapa3.endpoints.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return {
    error: null,
    mensaje: `Se especificaron ${etapa3.endpoints.length} endpoints.${aviso}`,
  };
}

export async function aprobarApi(
  _previo: EstadoEtapa3,
  formData: FormData,
): Promise<EstadoEtapa3> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const leido = await leerProyecto(proyectoId);
  if (!leido) return { error: "No se pudo cargar el proyecto." };
  const { estado, version } = leido;

  const etapa2 = leerEtapa2(estado.etapa2);
  const etapa3 = leerEtapa3(estado.etapa3);
  const entidades = etapa2.entidades.map((entidad) => entidad.nombre);

  if (!apiAprobable(etapa3, entidades)) {
    return { error: "La especificación tiene inconsistencias que hay que resolver." };
  }

  const { error } = await guardar(proyectoId, version, estado, { ...etapa3, aprobado: true }, 4);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.apiAprobada, {
    endpoints: etapa3.endpoints.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: "Especificación aprobada." };
}
