import type { ClaimsDeSesion } from "@/lib/auth/sesion";
import { tokenMencionaProyecto } from "@/lib/auth/sesion";
import { Fecha } from "./fecha";

/**
 * Qué lleva el token de esta sesión.
 *
 * Está a la vista porque es una decisión de diseño que conviene poder
 * mostrar, no solo contar. El token dice quién eres y en qué proyectos
 * participas, y no lleva tu correo ni tu teléfono: un hook los vacía antes de
 * emitirlo.
 *
 * Lo que importa de esta pantalla es la última línea. Los identificadores
 * están ahí, pero las políticas de la base no les hacen caso: consultan la
 * tabla en cada petición. Si se apoyaran en el token, quitarle el acceso a
 * alguien no surtiría efecto hasta que su token expirara, una hora después.
 */
export function Sesion({
  claims,
  proyectoId,
}: {
  claims: ClaimsDeSesion;
  proyectoId: string;
}) {
  const cuantos = claims.proyectos.length;

  return (
    <section className="vidrio flex flex-col gap-2 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium">Tu sesión</h2>
        <span className="text-xs text-[var(--texto-tenue)]">
          {cuantos} {cuantos === 1 ? "proyecto" : "proyectos"} en el token
        </span>
      </div>

      <p className="text-xs text-[var(--texto-tenue)]">
        El token de sesión lleva tu identificador y los proyectos donde
        participas. No lleva tu correo ni tu teléfono: un hook los vacía antes
        de emitirlo.
      </p>

      {cuantos === 0 ? (
        <p className="text-sm text-[var(--texto-tenue)]">
          Tu token todavía no trae la lista. Cierra sesión y vuelve a entrar
          para que se emita uno nuevo.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {claims.proyectos.map((id) => (
            <li
              key={id}
              className="vidrio-interior flex items-center gap-2 px-2.5 py-1.5"
            >
              <span className="tecnico truncate text-xs">{id}</span>
              {id === proyectoId && (
                <span className="insignia ml-auto shrink-0">este</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {claims.expira && (
        <p className="text-xs text-[var(--texto-tenue)]">
          {/* Sin punto detrás de la hora: en castellano «a. m.» ya termina en
              uno, y quedaban dos seguidos. */}
          Vence el <Fecha valor={claims.expira} /> y al renovarse se vuelve a
          calcular.
        </p>
      )}

      <p className="text-xs text-[var(--texto-suave)]">
        {tokenMencionaProyecto(claims, proyectoId)
          ? "Este proyecto está en tu token, pero no es eso lo que te deja entrar: "
          : "Este proyecto no está en tu token, y aun así puedes entrar: "}
        quien decide es la política de la base de datos, que consulta la tabla
        de participantes en cada petición. Así, quitarle el acceso a alguien
        surte efecto de inmediato y no cuando su token expire.
      </p>
    </section>
  );
}
