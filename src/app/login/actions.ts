"use server";

import { redirect } from "next/navigation";
import {
  esquemaCredenciales,
  esquemaRegistro,
} from "@/lib/auth/credenciales";
import { createClient } from "@/lib/supabase/server";

export type EstadoAuth = { error: string | null; mensaje?: string };

function leerCredenciales(formData: FormData) {
  return {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
}

/**
 * Traduce lo que devuelve Supabase.
 *
 * Decir «correo o contraseña incorrectos» sin distinguir es lo correcto para
 * unas credenciales que no calzan: un mensaje preciso le confirma a quien
 * prueba direcciones cuáles están registradas. Pero una cuenta sin confirmar
 * no es ese caso: la persona ya sabe que existe, y sin este mensaje se queda
 * probando contraseñas que están bien.
 */
function errorDeEntrada(codigo: string | undefined, mensaje: string): string {
  if (codigo === "email_not_confirmed") {
    return "Esa cuenta todavía no está confirmada. Busca el correo que te enviamos y abre el enlace.";
  }

  if (codigo === "over_request_rate_limit" || mensaje.toLowerCase().includes("rate limit")) {
    return "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.";
  }

  return "Correo o contraseña incorrectos.";
}

export async function iniciarSesion(
  _estado: EstadoAuth,
  formData: FormData,
): Promise<EstadoAuth> {
  const datos = esquemaCredenciales.safeParse(leerCredenciales(formData));
  if (!datos.success) {
    return { error: datos.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(datos.data);

  if (error) {
    return { error: errorDeEntrada(error.code, error.message) };
  }

  redirect("/proyectos");
}

export async function registrarse(
  _estado: EstadoAuth,
  formData: FormData,
): Promise<EstadoAuth> {
  const datos = esquemaRegistro.safeParse(leerCredenciales(formData));
  if (!datos.success) {
    return { error: datos.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(datos.data);

  if (error) {
    const limite =
      error.code === "over_email_send_rate_limit" ||
      error.message.toLowerCase().includes("rate limit");

    return {
      error: limite
        ? "Se enviaron demasiados correos seguidos. Espera unos minutos."
        : "No se pudo crear la cuenta. Revisa el correo ingresado.",
    };
  }

  // Si el proyecto no exige confirmar el correo, Supabase devuelve la sesión
  // ya iniciada. Mandar a esa persona a revisar un correo que nunca va a
  // llegar la dejaría esperando en una pantalla sin salida.
  if (data.session) {
    redirect("/proyectos");
  }

  return {
    error: null,
    mensaje: `Te enviamos un correo a ${datos.data.email} para confirmar la cuenta.`,
  };
}

export async function cerrarSesion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
