"use client";

import { useActionState } from "react";
import {
  aceptarInvitacion,
  rechazarInvitacion,
  type EstadoMembresia,
} from "@/lib/proyectos/membresia-accion";
import type { Invitacion } from "@/lib/proyectos/tipos";

const INICIAL: EstadoMembresia = { error: null };

/**
 * Las invitaciones que esperan respuesta.
 *
 * Van arriba del listado y no escondidas en una pestaña: es lo único de esta
 * pantalla que le pide algo a quien entra. Antes esto no existía, porque
 * invitar metía a la persona al proyecto sin preguntarle.
 */
export function Invitaciones({ invitaciones }: { invitaciones: Invitacion[] }) {
  if (invitaciones.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <h2 className="text-sm font-medium">
          Te invitaron a {invitaciones.length === 1 ? "un proyecto" : "unos proyectos"}
        </h2>
        <span className="text-xs text-[var(--texto-tenue)]">
          {invitaciones.length} sin contestar
        </span>
      </div>

      <ul className="flex flex-col gap-2">
        {invitaciones.map((invitacion) => (
          <li key={invitacion.proyecto_id}>
            <Fila invitacion={invitacion} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Fila({ invitacion }: { invitacion: Invitacion }) {
  const [aceptado, aceptar, aceptando] = useActionState(aceptarInvitacion, INICIAL);
  const [rechazado, rechazar, rechazando] = useActionState(rechazarInvitacion, INICIAL);
  const ocupado = aceptando || rechazando;
  const error = aceptado.error ?? rechazado.error;

  return (
    <div className="vidrio flex flex-col gap-3 px-6 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-lg font-medium tracking-tight">{invitacion.nombre}</span>
          <span className="text-sm text-[var(--texto-suave)]">
            {invitacion.invitado_por
              ? `${invitacion.invitado_por} te invitó como ${invitacion.rol}.`
              : `Te invitaron como ${invitacion.rol}.`}{" "}
            {invitacion.rol === "lector"
              ? "Vas a poder mirar el proyecto, no modificarlo."
              : "Vas a poder avanzar las etapas."}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Dos formularios y no uno con dos botones: así cada acción lleva
              su propio estado de carga y un fallo al rechazar no deja al
              aceptar mostrando un error que no es suyo. */}
          <form action={rechazar}>
            <input type="hidden" name="proyectoId" value={invitacion.proyecto_id} />
            <button disabled={ocupado} className="boton boton-secundario">
              {rechazando ? "Rechazando…" : "Rechazar"}
            </button>
          </form>

          <form action={aceptar}>
            <input type="hidden" name="proyectoId" value={invitacion.proyecto_id} />
            <button disabled={ocupado} className="boton boton-principal">
              {aceptando ? "Entrando…" : "Aceptar"}
            </button>
          </form>
        </div>
      </div>

      {error && <p className="text-sm text-[var(--peligro)]">{error}</p>}
      {rechazado.mensaje && (
        <p className="text-sm text-[var(--texto-tenue)]">{rechazado.mensaje}</p>
      )}
    </div>
  );
}
