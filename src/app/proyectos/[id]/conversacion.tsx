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
          <p className="text-sm text-[var(--texto-tenue)]">
            Describe tu idea en una o dos frases para empezar la entrevista.
          </p>
        )}
        {mensajes.map((mensaje, i) => (
          <div
            key={`${mensaje.fecha}-${i}`}
            className={
              mensaje.rol === "usuario"
                ? "max-w-[85%] self-end rounded-2xl rounded-br-md bg-[var(--blanco)] px-4 py-2.5 text-sm text-[var(--medianoche)]"
                : "vidrio-interior max-w-[85%] self-start rounded-2xl rounded-bl-md px-4 py-2.5 text-sm"
            }
          >
            {mensaje.contenido}
          </div>
        ))}
      </div>

      {soloLectura ? (
        <p className="text-sm text-[var(--texto-tenue)]">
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
            className="campo w-full"
          />
          {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
          <button
            disabled={enviando}
            className="boton boton-principal self-start"
          >
            {enviando ? "Pensando…" : "Enviar"}
          </button>
        </form>
      )}
    </div>
  );
}
