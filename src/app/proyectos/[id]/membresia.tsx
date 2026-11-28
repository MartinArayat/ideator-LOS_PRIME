"use client";

import { useActionState } from "react";
import {
  salirDelProyecto,
  traspasarPropiedad,
  type EstadoMembresia,
} from "@/lib/proyectos/membresia-accion";
import { nombreVisible } from "@/lib/proyectos/membresia";
import type { Miembro } from "@/lib/proyectos/tipos";

const INICIAL: EstadoMembresia = { error: null };

/**
 * Salir del proyecto.
 *
 * Hasta ahora no existía: entrabas porque alguien te metía y te quedabas para
 * siempre. Al propietario no se le ofrece, porque su proyecto quedaría sin
 * nadie que pueda invitar, cambiar roles ni borrarlo; él traspasa primero.
 */
export function SalirDelProyecto({
  proyectoId,
  nombre,
}: {
  proyectoId: string;
  nombre: string;
}) {
  const [estado, accion, saliendo] = useActionState(salirDelProyecto, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <p className="text-sm opacity-80">
        Dejas de ver «{nombre}» y todo su contenido. El proyecto sigue existiendo
        para el resto, y pueden volver a invitarte.
      </p>
      <button disabled={saliendo} className="boton boton-peligro self-start">
        {saliendo ? "Saliendo…" : "Salir del proyecto"}
      </button>
      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
    </form>
  );
}

/**
 * Traspasar la propiedad.
 *
 * Es lo que le falta al propietario para poder salir, y también lo que evita
 * que un proyecto quede huérfano si quien lo creó deja el equipo.
 *
 * Solo aparecen los miembros activos: dejarle un proyecto a alguien que ni
 * siquiera contestó la invitación lo dejaría sin dueño efectivo.
 */
export function TraspasarPropiedad({
  proyectoId,
  candidatos,
}: {
  proyectoId: string;
  candidatos: Miembro[];
}) {
  const [estado, accion, traspasando] = useActionState(traspasarPropiedad, INICIAL);

  if (candidatos.length === 0) {
    return (
      <p className="text-sm text-[var(--texto-tenue)]">
        Para traspasar el proyecto primero tiene que haber alguien más dentro que
        haya aceptado su invitación.
      </p>
    );
  }

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <p className="text-sm text-[var(--texto-suave)]">
        Esa persona pasa a ser propietaria y tú quedas como editor. Después puedes
        salir del proyecto si quieres.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <select name="usuarioId" className="campo max-w-xs" defaultValue="">
          <option value="" disabled>
            Elige a quién
          </option>
          {candidatos.map((miembro) => (
            <option key={miembro.usuario_id} value={miembro.usuario_id}>
              {nombreVisible(miembro.perfiles)} · {miembro.rol}
            </option>
          ))}
        </select>

        <button disabled={traspasando} className="boton boton-secundario">
          {traspasando ? "Traspasando…" : "Traspasar"}
        </button>
      </div>

      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
      {estado.mensaje && <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>}
    </form>
  );
}
