"use client";

import { useActionState, useEffect, useRef } from "react";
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
  const caja = useRef<HTMLDivElement>(null);

  /**
   * Abre y se queda en el último mensaje.
   *
   * Una caja con scroll empieza arriba, así que una conversación de cuarenta
   * mensajes se abría por el principio y había que bajar hasta el final para
   * ver la pregunta que toca responder. Que es justo lo único que importa al
   * entrar.
   */
  useEffect(() => {
    const nodo = caja.current;
    if (nodo) nodo.scrollTop = nodo.scrollHeight;
  }, [mensajes.length]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Los mensajes scrollean dentro de su caja y el formulario queda
          siempre a la vista. Antes una conversación larga lo empujaba fuera
          de la pantalla y había que bajar para poder responder.
          En dos columnas crece hasta llenar la columna; apilado se topa,
          porque si no empujaría el formulario fuera de la pantalla igual. */}
      <div
        ref={caja}
        className="flex max-h-[26rem] min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1 lg:max-h-none"
      >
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
        <form action={accion} className="flex shrink-0 flex-col gap-2">
          <input type="hidden" name="proyectoId" value={proyectoId} />
          <textarea
            name="mensaje"
            rows={2}
            required
            placeholder="Escribe tu respuesta…"
            className="campo w-full"
          />
          {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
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
