"use client";

import { useActionState } from "react";
import { eliminarProyecto, type EstadoFormulario } from "@/lib/proyectos/acciones";

const INICIAL: EstadoFormulario = { error: null };

export function EliminarProyecto({
  proyectoId,
  nombre,
}: {
  proyectoId: string;
  nombre: string;
}) {
  const [estado, accion, eliminando] = useActionState(eliminarProyecto, INICIAL);

  return (
    <form
      action={accion}
      onSubmit={(evento) => {
        // Es irreversible: se borran también los miembros y el historial.
        const confirmado = window.confirm(
          `¿Eliminar «${nombre}»? Se perderán la definición, los participantes y el historial. Esta acción no se puede deshacer.`,
        );
        if (!confirmado) evento.preventDefault();
      }}
      className="flex flex-col gap-2"
    >
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={eliminando}
        className="self-start rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
      >
        {eliminando ? "Eliminando…" : "Eliminar proyecto"}
      </button>
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
    </form>
  );
}
