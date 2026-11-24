"use client";

import { useActionState } from "react";
import {
  descartarBloqueante,
  type EstadoDescarte,
} from "@/lib/proyectos/bloqueante-accion";
import type { PreguntaBloqueante } from "@/lib/proyectos/estado";

const INICIAL: EstadoDescarte = { error: null };

export function Bloqueantes({
  proyectoId,
  pendientes,
  soloLectura,
}: {
  proyectoId: string;
  pendientes: PreguntaBloqueante[];
  soloLectura: boolean;
}) {
  const [estado, accion, descartando] = useActionState(descartarBloqueante, INICIAL);

  if (pendientes.length === 0) return null;

  return (
    <section className="caja-alerta">
      <h2 className="font-medium">
        Decisiones bloqueantes ({pendientes.length})
      </h2>
      <p className="mb-3 text-sm opacity-80">
        No se puede avanzar a la etapa siguiente hasta resolverlas.
      </p>

      <ul className="flex flex-col gap-3">
        {pendientes.map((pregunta) => (
          <li key={pregunta.id} className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{pregunta.pregunta}</span>
            <span className="opacity-75">
              {pregunta.porQueBloquea}
            </span>
            {!soloLectura && (
              <form action={accion} className="mt-1">
                <input type="hidden" name="proyectoId" value={proyectoId} />
                <input type="hidden" name="bloqueanteId" value={pregunta.id} />
                <button
                  disabled={descartando}
                  className="boton boton-secundario !px-2.5 !py-1 !text-xs"
                >
                  {descartando ? "Descartando…" : "No aplica"}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>

      {estado.error && <p className="mt-2 text-sm text-[var(--peligro)]">{estado.error}</p>}
    </section>
  );
}
