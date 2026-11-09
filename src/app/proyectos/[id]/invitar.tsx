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
          className="campo flex-1"
        />
        <select
          name="rol"
          defaultValue="editor"
          className="campo"
        >
          <option value="editor">Editor</option>
          <option value="lector">Lector</option>
        </select>
        <button
          disabled={enviando}
          className="boton boton-principal"
        >
          {enviando ? "…" : "Invitar"}
        </button>
      </div>
      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado.mensaje && <p className="text-sm text-green-600">{estado.mensaje}</p>}
    </form>
  );
}
