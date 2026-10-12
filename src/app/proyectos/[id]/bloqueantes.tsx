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
    <section className="rounded-lg border border-amber-400 bg-amber-50 p-4 dark:bg-amber-950/30">
      <h2 className="font-medium text-amber-900 dark:text-amber-200">
        Decisiones bloqueantes ({pendientes.length})
      </h2>
      <p className="mb-3 text-sm text-amber-800 dark:text-amber-300">
        No se puede avanzar a la etapa siguiente hasta resolverlas.
      </p>

      <ul className="flex flex-col gap-3">
        {pendientes.map((pregunta) => (
          <li key={pregunta.id} className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{pregunta.pregunta}</span>
            <span className="text-amber-700 dark:text-amber-400">
              {pregunta.porQueBloquea}
            </span>
            {!soloLectura && (
              <form action={accion} className="mt-1">
                <input type="hidden" name="proyectoId" value={proyectoId} />
                <input type="hidden" name="bloqueanteId" value={pregunta.id} />
                <button
                  disabled={descartando}
                  className="rounded-md border border-amber-500 px-2 py-1 text-xs text-amber-900 transition hover:bg-amber-100 disabled:opacity-60 dark:text-amber-200 dark:hover:bg-amber-900/40"
                >
                  {descartando ? "Descartando…" : "No aplica"}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>

      {estado.error && <p className="mt-2 text-sm text-red-700">{estado.error}</p>}
    </section>
  );
}
