import { z } from "zod";

/**
 * Qué se acepta como correo y contraseña.
 *
 * Vive aparte de la acción porque un archivo con «use server» solo puede
 * exportar funciones asíncronas, y estas reglas se pueden probar sin levantar
 * Supabase ni simular una sesión.
 *
 * Se valida en el servidor aunque el formulario ya lo haga: el navegador
 * comprueba lo que se escribe en la pantalla, y la acción también responde a
 * lo que llegue por cualquier otro camino.
 */

/** Lo mínimo que acepta Supabase. Repetirlo evita un viaje de ida y vuelta. */
export const LARGO_MINIMO = 8;

/**
 * El correo se limpia antes de comprobarlo, no después.
 *
 * Un espacio al final al copiar y pegar es lo más común que pasa en un
 * formulario de entrada, y rechazarlo por «correo inválido» no ayuda a nadie.
 * En minúsculas porque es como se guarda, y si no, invitar por correo no
 * encontraría a quien se registró escribiendo una mayúscula.
 */
const correo = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Ese correo no parece válido."));

export const esquemaCredenciales = z.object({
  email: correo,
  password: z.string().min(1, "Escribe tu contraseña."),
});

/**
 * Para crear una cuenta se exige largo; para entrar no.
 *
 * Pedirle ocho caracteres a quien está iniciando sesión confunde el error:
 * su contraseña ya existe y el problema es otro.
 */
export const esquemaRegistro = z.object({
  email: correo,
  password: z
    .string()
    .min(LARGO_MINIMO, `La contraseña debe tener al menos ${LARGO_MINIMO} caracteres.`),
});

export type Credenciales = z.infer<typeof esquemaCredenciales>;
