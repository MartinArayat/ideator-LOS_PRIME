"use client";

import { useActionState } from "react";
import { invitarMiembro, type EstadoFormulario } from "@/lib/proyectos/acciones";

const INICIAL: EstadoFormulario = { error: null };

export function Invitar({ proyectoId }: { proyectoId: string }) {
  const [estado, accion, enviando] = useActionState(invitarMiembro, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <div className="flex gap-2">
        <input
          name="email"
          type="email"
          required
          placeholder="correo@alumnos.uai.cl"
          className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />
        <select
          name="rol"
          defaultValue="editor"
          className="rounded-md border border-zinc-300 px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="editor">Editor</option>
          <option value="lector">Lector</option>
        </select>
        <button
          disabled={enviando}
          className="rounded-md bg-zinc-900 px-3 py-2 text-sm text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {enviando ? "…" : "Invitar"}
        </button>
      </div>
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado.mensaje && <p className="text-sm text-green-600">{estado.mensaje}</p>}
    </form>
  );
}
