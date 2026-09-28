"use client";

import { useActionState } from "react";
import { crearProyecto, type EstadoFormulario } from "@/lib/proyectos/acciones";

const INICIAL: EstadoFormulario = { error: null };

export function NuevoProyecto() {
  const [estado, accion, enviando] = useActionState(crearProyecto, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="font-medium">Nuevo proyecto</h2>

      <input
        name="nombre"
        required
        minLength={3}
        placeholder="Nombre del proyecto"
        className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
      />
      <textarea
        name="descripcion"
        rows={2}
        placeholder="Descripción (opcional)"
        className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
      />

      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}

      <button
        disabled={enviando}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {enviando ? "Creando…" : "Crear proyecto"}
      </button>
    </form>
  );
}
