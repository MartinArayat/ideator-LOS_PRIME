import { z } from "zod";

/**
 * Lo que el token de sesión dice de quien lo trae.
 *
 * El hook de Supabase agrega un claim `proyectos` con los identificadores de
 * los proyectos donde la persona participa. Aquí se lee, y nada más: la
 * autorización no se apoya en esto.
 *
 * Esa es la decisión que importa. Un token es una foto del momento en que se
 * emitió y dura una hora. Si las políticas de la base confiaran en el claim,
 * quitarle el acceso a alguien no surtiría efecto hasta que su token
 * expirara. Consultando la tabla en cada query, revocar es inmediato.
 *
 * El claim sirve para otra cosa: que el cliente sepa de entrada dónde
 * participa sin tener que preguntarlo, y para poder mostrar en pantalla qué
 * viaja en la sesión.
 */

const esquemaClaims = z.object({
  sub: z.string().optional(),
  proyectos: z.array(z.string()).catch([]).default([]),
  exp: z.number().optional(),
});

export type ClaimsDeSesion = {
  usuarioId: string | null;
  proyectos: string[];
  /** Cuándo deja de valer, si el token lo dice. */
  expira: Date | null;
};

export const SIN_SESION: ClaimsDeSesion = {
  usuarioId: null,
  proyectos: [],
  expira: null,
};

/**
 * Lee los claims de un token ya verificado.
 *
 * Recibe el objeto, no la cadena: quien llama usa `getClaims()` del cliente
 * de Supabase, que comprueba la firma. Decodificar el token a mano aquí
 * significaría creerle a lo que mande el navegador.
 */
export function leerClaims(crudos: unknown): ClaimsDeSesion {
  const resultado = esquemaClaims.safeParse(crudos ?? {});
  if (!resultado.success) return SIN_SESION;

  const { sub, proyectos, exp } = resultado.data;

  return {
    usuarioId: sub ?? null,
    // Sin repetidos y sin vacíos: lo que se muestra tiene que poder contarse.
    proyectos: [...new Set(proyectos.map((id) => id.trim()).filter(Boolean))],
    expira: typeof exp === "number" ? new Date(exp * 1000) : null,
  };
}

/** Si el token dice que esta persona participa en ese proyecto. */
export function tokenMencionaProyecto(claims: ClaimsDeSesion, proyectoId: string): boolean {
  return claims.proyectos.includes(proyectoId);
}
