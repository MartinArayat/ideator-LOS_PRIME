"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { proponerPantallas } from "@/lib/ia/etapa4";
import { ErrorIA } from "@/lib/ia/proveedor";
import { leerEstado, type EstadoProyecto } from "./estado";
import { leerEtapa3 } from "./etapa3";
import { frontendAprobable, leerEtapa4, type Etapa4 } from "./etapa4";
import {
  ajustarNombres,
  combinarNavegacion,
  combinarPantallas,
  navegacionBasica,
  pantallasDeLaApi,
} from "./etapa4-pantallas";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES } from "./tipos";

export type EstadoEtapa4 = { error: string | null; mensaje?: string };

async function cargar(proyectoId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .select("estado")
    .eq("id", proyectoId)
    .maybeSingle();

  if (error || !data) return null;
  return leerEstado(data.estado);
}

async function guardar(proyectoId: string, estado: EstadoProyecto, etapa4: Etapa4, etapa?: number) {
  const supabase = await createClient();
  const cambios: Record<string, unknown> = {
    estado: { ...estado, etapa4 },
    actualizado_en: new Date().toISOString(),
  };
  if (etapa) cambios.etapa_actual = etapa;
  return supabase.from("proyectos").update(cambios).eq("id", proyectoId);
}

/** Deriva las pantallas de la API y pide a la IA las del recorrido. */
export async function generarPantallas(
  _previo: EstadoEtapa4,
  formData: FormData,
): Promise<EstadoEtapa4> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const estado = await cargar(proyectoId);
  if (!estado) return { error: "No se pudo cargar el proyecto." };

  const etapa3 = leerEtapa3(estado.etapa3);
  if (!etapa3.aprobado) {
    return { error: "Primero hay que aprobar la especificación de la API." };
  }

  const base = pantallasDeLaApi(etapa3);

  let extras: Awaited<ReturnType<typeof proponerPantallas>> = {
    pantallas: [],
    navegacion: [],
  };
  let aviso = "";
  try {
    extras = await proponerPantallas(estado.etapa1, etapa3);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    aviso = ` No se pudieron agregar las pantallas del recorrido: ${detalle}`;
  }

  const pantallas = combinarPantallas(base, extras.pantallas);
  const etapa4: Etapa4 = {
    pantallas,
    navegacion: ajustarNombres(
      combinarNavegacion(navegacionBasica(pantallas), extras.navegacion),
      pantallas,
    ),
    aprobado: false,
  };

  const { error } = await guardar(proyectoId, estado, etapa4, 4);
  if (error) return { error: "No se pudieron guardar las pantallas." };

  await registrarCambio(proyectoId, ACCIONES.pantallasGeneradas, {
    pantallas: etapa4.pantallas.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return {
    error: null,
    mensaje: `Se definieron ${etapa4.pantallas.length} pantallas.${aviso}`,
  };
}

export async function aprobarPantallas(
  _previo: EstadoEtapa4,
  formData: FormData,
): Promise<EstadoEtapa4> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario" && rol !== "editor") {
    return { error: "No tienes permisos para modificar este proyecto." };
  }

  const estado = await cargar(proyectoId);
  if (!estado) return { error: "No se pudo cargar el proyecto." };

  const etapa3 = leerEtapa3(estado.etapa3);
  const etapa4 = leerEtapa4(estado.etapa4);
  const roles = estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre);

  if (!frontendAprobable(etapa4, etapa3, roles)) {
    return { error: "Las pantallas tienen inconsistencias que hay que resolver." };
  }

  const { error } = await guardar(proyectoId, estado, { ...etapa4, aprobado: true }, 5);
  if (error) return { error: "No se pudieron aprobar las pantallas." };

  await registrarCambio(proyectoId, ACCIONES.pantallasAprobadas, {
    pantallas: etapa4.pantallas.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`);
  return { error: null, mensaje: "Pantallas aprobadas." };
}
