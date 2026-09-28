"use client";

import { useActionState } from "react";
import {
  responderEtapa1,
  type EstadoConversacion,
} from "@/lib/proyectos/etapa1-accion";
import type { Mensaje } from "@/lib/proyectos/estado";

const INICIAL: EstadoConversacion = { error: null };

export function Conversacion({
  proyectoId,
  mensajes,
  soloLectura,
}: {
  proyectoId: string;
  mensajes: Mensaje[];
  soloLectura: boolean;
}) {
  const [estado, accion, enviando] = useActionState(responderEtapa1, INICIAL);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {mensajes.length === 0 && (
          <p className="text-sm text-zinc-500">
            Describe tu idea en una o dos frases para empezar la entrevista.
          </p>
        )}
        {mensajes.map((mensaje, i) => (
          <div
            key={`${mensaje.fecha}-${i}`}
            className={
              mensaje.rol === "usuario"
                ? "self-end rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "self-start rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900"
            }
          >
            {mensaje.contenido}
          </div>
        ))}
      </div>

      {soloLectura ? (
        <p className="text-sm text-zinc-500">
          Tu rol es de lectura: puedes seguir el avance pero no responder.
        </p>
      ) : (
        <form action={accion} className="flex flex-col gap-2">
          <input type="hidden" name="proyectoId" value={proyectoId} />
          <textarea
            name="mensaje"
            rows={3}
            required
            placeholder="Escribe tu respuesta…"
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
          {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
          <button
            disabled={enviando}
            className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {enviando ? "Pensando…" : "Enviar"}
          </button>
        </form>
      )}
    </div>
  );
}
