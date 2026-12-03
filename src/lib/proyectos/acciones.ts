"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  DESCRIPCION_DEMOSTRACION,
  NOMBRE_DEMOSTRACION,
  estadoDeDemostracion,
} from "./demostracion";
import { estadoInicial } from "./estado";
import { obtenerMiRol, registrarCambio } from "./consultas";
import { ACCIONES, type RolProyecto } from "./tipos";

export type EstadoFormulario = { error: string | null; mensaje?: string };

const esquemaProyecto = z.object({
  nombre: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres.").max(120),
  descripcion: z.string().trim().max(2000).optional(),
});

const esquemaInvitacion = z.object({
  email: z.email("Ingresa un correo válido."),
  rol: z.enum(["editor", "lector"]),
});

/**
 * Crea una copia del proyecto de ejemplo para quien lo pide.
 *
 * Es una copia por persona y no un proyecto compartido: así se puede tocar,
 * romper y borrar sin afectar a nadie, y las politicas de la base siguen
 * valiendo igual, porque cada quien es dueño del suyo.
 *
 * Llega con las seis etapas aprobadas, de modo que se puede entrar, mirar
 * cada etapa y generar los dos documentos sin haber conversado con el
 * modelo. Es lo que permite entender qué hace la aplicación sin recorrer
 * todo el proceso primero.
 */
export async function crearProyectoDeDemostracion(): Promise<EstadoFormulario> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("proyectos")
    .insert({
      nombre: NOMBRE_DEMOSTRACION,
      descripcion: DESCRIPCION_DEMOSTRACION,
      creador_id: user.id,
      estado: estadoDeDemostracion(),
      // Las seis etapas estan hechas: lo que queda es la revision final.
      etapa_actual: 6,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("No se pudo crear el proyecto de demostración", {
      usuario: user.id,
      codigo: error?.code,
      mensaje: error?.message,
    });
    return { error: "No se pudo crear el proyecto de ejemplo. Inténtalo de nuevo." };
  }

  await registrarCambio(data.id, ACCIONES.proyectoCreado, {
    nombre: NOMBRE_DEMOSTRACION,
  });

  redirect(`/proyectos/${data.id}`);
}

export async function crearProyecto(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const datos = esquemaProyecto.safeParse({
    nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") || undefined,
  });

  if (!datos.success) {
    return { error: datos.error.issues[0].message };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("proyectos")
    .insert({
      nombre: datos.data.nombre,
      descripcion: datos.data.descripcion ?? null,
      creador_id: user.id,
      estado: estadoInicial(),
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("No se pudo crear el proyecto", {
      usuario: user.id,
      codigo: error?.code,
      mensaje: error?.message,
      detalle: error?.details,
      pista: error?.hint,
    });
    return { error: "No se pudo crear el proyecto. Inténtalo de nuevo." };
  }

  await registrarCambio(data.id, ACCIONES.proyectoCreado, {
    nombre: datos.data.nombre,
  });

  redirect(`/proyectos/${data.id}`);
}

export async function invitarMiembro(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const proyectoId = String(formData.get("proyectoId") ?? "");
  const datos = esquemaInvitacion.safeParse({
    email: formData.get("email"),
    rol: formData.get("rol"),
  });

  if (!datos.success) {
    return { error: datos.error.issues[0].message };
  }

  // Se comprueba antes para dar un mensaje claro; la barrera real es la
  // política RLS, que rechaza el insert aunque alguien llame directo a la API.
  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario") {
    return { error: "Solo el propietario del proyecto puede invitar personas." };
  }

  const supabase = await createClient();
  const correo = datos.data.email.toLowerCase();

  // Por función y no por consulta directa: leer `perfiles` filtrando por
  // correo permitía recorrer el padrón entero de usuarios. Esta responde de a
  // uno, con coincidencia exacta, y solo al propietario del proyecto.
  const { data: usuarioId, error: errorBusqueda } = await supabase.rpc(
    "buscar_perfil_por_correo",
    { p_proyecto: proyectoId, p_email: correo },
  );

  if (errorBusqueda) {
    return { error: "No se pudo buscar a esa persona." };
  }

  if (!usuarioId) {
    return {
      error: "No existe un usuario con ese correo. Debe registrarse en casAIdea primero.",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // El estado va explícito aunque la base ya lo ponga por defecto: lo que
  // una invitación hace —y lo que no hace, que es dar acceso— se lee aquí.
  const { error } = await supabase.from("proyecto_miembros").insert({
    proyecto_id: proyectoId,
    usuario_id: usuarioId as string,
    rol: datos.data.rol as RolProyecto,
    estado: "pendiente",
    invitado_por: user?.id ?? null,
  });

  if (error) {
    const yaEsMiembro = error.code === "23505";
    return {
      error: yaEsMiembro
        ? "Esa persona ya participa en el proyecto o tiene una invitación sin contestar."
        : "No se pudo invitar a esa persona.",
    };
  }

  await registrarCambio(proyectoId, ACCIONES.miembroInvitado, {
    email: correo,
    rol: datos.data.rol,
  });

  revalidatePath(`/proyectos/${proyectoId}`, "layout");
  return {
    error: null,
    mensaje: `Se le envió la invitación a ${correo}. Entra al proyecto cuando la acepte.`,
  };
}

/**
 * Elimina un proyecto. Solo el propietario puede hacerlo: se comprueba aquí
 * para dar un mensaje claro, y la política RLS lo impide de todos modos si
 * alguien llama directo a la API.
 */
export async function eliminarProyecto(
  _previo: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const proyectoId = String(formData.get("proyectoId") ?? "");

  const rol = await obtenerMiRol(proyectoId);
  if (rol !== "propietario") {
    return { error: "Solo el propietario del proyecto puede eliminarlo." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("proyectos").delete().eq("id", proyectoId);

  if (error) {
    console.error("No se pudo eliminar el proyecto", {
      proyectoId,
      codigo: error.code,
      mensaje: error.message,
    });
    return { error: "No se pudo eliminar el proyecto." };
  }

  revalidatePath("/proyectos");
  redirect("/proyectos");
}
