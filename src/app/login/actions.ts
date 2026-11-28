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

/**
 * Traduce lo que falla al crear una cuenta.
 *
 * «Revisa el correo ingresado» era la respuesta a todo, y para el caso más
 * común —el correo ya tiene cuenta— es una pista falsa: manda a revisar algo
 * que está perfecto. Quien lo lee prueba otra dirección en vez de hacer lo
 * único que sirve, que es iniciar sesión.
 *
 * Decir que el correo ya existe revela que esa dirección está registrada.
 * Es información que preferiríamos no dar, pero aquí no hay nada que
 * proteger que no esté ya expuesto: Supabase devuelve ese mismo error, y
 * quien quiera averiguarlo lo averigua igual. El costo de ocultarlo lo paga
 * cada persona que se queda atascada.
 */
function errorDeRegistro(codigo: string | undefined, mensaje: string): string {
  const texto = mensaje.toLowerCase();

  if (codigo === "user_already_exists" || texto.includes("already registered")) {
    return "Ya existe una cuenta con ese correo. Cambia a «Ya tengo cuenta» para entrar.";
  }

  if (codigo === "weak_password" || texto.includes("password")) {
    return "Esa contraseña es demasiado débil. Prueba con una más larga.";
  }

  if (codigo === "email_address_invalid" || texto.includes("invalid")) {
    return "Ese correo no parece válido.";
  }

  if (codigo === "over_email_send_rate_limit" || texto.includes("rate limit")) {
    return "Se enviaron demasiados correos seguidos. Espera unos minutos.";
  }

  if (codigo === "signup_disabled" || texto.includes("signups not allowed")) {
    return "El registro está deshabilitado en este momento.";
  }

  return "No se pudo crear la cuenta. Vuelve a intentarlo en un momento.";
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
    return { error: errorDeRegistro(error.code, error.message) };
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
