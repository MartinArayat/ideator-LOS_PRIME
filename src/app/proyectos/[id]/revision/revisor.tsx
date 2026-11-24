"use client";

import { useActionState } from "react";
import {
  revisarEnProfundidadAccion,
  type EstadoRevisor,
} from "@/lib/proyectos/revisor-accion";

const INICIAL: EstadoRevisor = { error: null };

/**
 * Lanza el revisor.
 *
 * Avisa de lo que cuesta antes de que lo aprieten, no después: tarda bastante
 * más que las otras acciones y gasta del saldo. Una espera larga sin aviso se
 * lee como que algo se colgó.
 */
export function LanzarRevisor({
  proyectoId,
  yaHubo,
}: {
  proyectoId: string;
  yaHubo: boolean;
}) {
  const [estado, accion, revisando] = useActionState(revisarEnProfundidadAccion, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />

      <button disabled={revisando} className="boton boton-secundario self-start">
        {revisando
          ? "Revisando, puede tardar un minuto…"
          : yaHubo
            ? "Volver a revisar"
            : "Revisión profunda"}
      </button>

      <p className="text-xs text-[var(--texto-tenue)]">
        {yaHubo
          ? "Reemplaza los hallazgos anteriores, que hablan de una versión previa."
          : "Lee las seis etapas buscando contradicciones entre ellas. Tarda más que las otras acciones."}
      </p>

      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
      {estado.mensaje && !estado.error && (
        <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>
      )}
    </form>
  );
}
