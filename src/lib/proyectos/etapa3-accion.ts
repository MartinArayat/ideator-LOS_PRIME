"use server";

import { revalidatePath } from "next/cache";
import { proponerEndpoints } from "@/lib/ia/etapa3";
import { asignarRolesDelCrud } from "@/lib/ia/etapa3-roles";
import { ErrorIA } from "@/lib/ia/proveedor";
import { type EstadoProyecto } from "./estado";
import { guardarSiNadieEscribio, leerProyecto } from "./guardado";
import { leerEtapa2 } from "./etapa2";
import { apiAprobable, leerEtapa3, type Etapa3 } from "./etapa3";
import { combinarEndpoints, endpointsDelModelo } from "./etapa3-crud";
import {
  aplicarRoles,
  cuantosSeAsignaron,
  endpointsSinRol,
} from "./roles-endpoints";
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
 * Pone permisos a los endpoints que derivó el código.
 *
 * El CRUD sale del modelo de datos y nace sin roles, porque de que exista la
 * entidad Reserva no se deduce que borrarla sea solo del coordinador. Antes
 * eso quedaba así: en una corrida de dieciocho endpoints, quince no decían
 * quién entraba, la API se agrupaba casi entera bajo «cualquiera con sesión»
 * y el documento final salía sin una política de acceso implementable.
 *
 * Va en su propia petición y con su propio botón. Encadenada detrás de la
 * generación, con un caso grande la segunda llamada se comía lo que quedara
 * del tiempo y arrastraba a la primera, que ya se había pagado. Separadas,
 * los endpoints quedan guardados pase lo que pase con los permisos.
 */
export async function asignarPermisosAccion(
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

  const previa = leerEtapa3(estado.etapa3);
  const roles = estado.etapa1.tiposDeUsuario.map((usuario) => usuario.nombre);
  const sinRol = endpointsSinRol(previa.endpoints);

  if (roles.length === 0) {
    return { error: "La etapa 1 no declara ningún tipo de usuario, así que no hay roles que asignar." };
  }

  if (sinRol.length === 0) {
    return { error: "Todos los endpoints que piden sesión ya dicen quién puede usarlos." };
  }

  let asignaciones;
  try {
    asignaciones = await asignarRolesDelCrud(estado.etapa1, sinRol, roles);
  } catch (error) {
    const detalle = error instanceof ErrorIA ? error.message : "Error inesperado.";
    return { error: `No se pudieron asignar los permisos. ${detalle}` };
  }

  const conRoles = aplicarRoles(previa.endpoints, asignaciones, roles);
  const cuantos = cuantosSeAsignaron(previa.endpoints, conRoles);

  const { error } = await guardar(
    proyectoId,
    version,
    estado,
    { ...previa, endpoints: conRoles, aprobado: false },
  );
  if (error) return { error };

  revalidatePath(`/proyectos/${proyectoId}`, "layout");

  const faltan = sinRol.length - cuantos;
  return {
    error: null,
    mensaje:
      faltan > 0
        ? `Se asignaron permisos a ${cuantos} endpoints. ${faltan} siguen sin rol.`
        : `Se asignaron permisos a ${cuantos} endpoints.`,
  };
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

  const combinados = combinarEndpoints(base, extras.endpoints);

  const etapa3: Etapa3 = {
    endpoints: combinados,
    notas: extras.notas,
    aprobado: false,
  };

  // Los permisos van en una petición aparte, no encadenados aquí. Dos
  // llamadas al modelo seguidas en una misma petición es lo que tumbó la
  // etapa 5 con un caso grande: la segunda se come lo que quede del tiempo,
  // y si no alcanza se pierde también la primera, que ya estaba pagada.
  const sinPermisos = endpointsSinRol(combinados).length;

  const { error } = await guardar(proyectoId, version, estado, etapa3, 3);
  if (error) return { error };

  await registrarCambio(proyectoId, ACCIONES.apiGenerada, {
    endpoints: etapa3.endpoints.length,
  });

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return {
    error: null,
    mensaje:
      sinPermisos > 0
        ? `Se especificaron ${etapa3.endpoints.length} endpoints. ${sinPermisos} todavía no dicen qué rol puede usarlos.${aviso}`
        : `Se especificaron ${etapa3.endpoints.length} endpoints.${aviso}`,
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

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return { error: null, mensaje: "Especificación aprobada." };
}
