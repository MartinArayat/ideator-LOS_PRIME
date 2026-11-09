"use client";

import { useActionState } from "react";
import { crearProyecto, type EstadoFormulario } from "@/lib/proyectos/acciones";

const INICIAL: EstadoFormulario = { error: null };

export function NuevoProyecto() {
  const [estado, accion, enviando] = useActionState(crearProyecto, INICIAL);

  return (
    <form action={accion} className="vidrio-alto flex flex-col gap-4 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium tracking-tight">Empezar algo nuevo</h2>
        <p className="text-sm text-[var(--texto-tenue)]">
          Solo necesitas un nombre. La idea se va a ir aclarando en la entrevista.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <input
          name="nombre"
          required
          minLength={3}
          placeholder="Nombre del proyecto"
          className="campo w-full"
        />
        <textarea
          name="descripcion"
          rows={2}
          placeholder="Descripción (opcional)"
          className="campo w-full resize-none"
        />
      </div>

      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}

      <button disabled={enviando} className="boton boton-principal self-start">
        {enviando ? "Creando…" : "Crear proyecto"}
      </button>
    </form>
  );
}
