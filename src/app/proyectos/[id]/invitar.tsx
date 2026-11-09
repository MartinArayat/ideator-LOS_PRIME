"use client";

import { useActionState } from "react";
import { invitarMiembro, type EstadoFormulario } from "@/lib/proyectos/acciones";

const INICIAL: EstadoFormulario = { error: null };

export function Invitar({ proyectoId }: { proyectoId: string }) {
  const [estado, accion, enviando] = useActionState(invitarMiembro, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-xs text-[var(--texto-tenue)]">
          Correo de quien invitas
          <input
            name="email"
            type="email"
            required
            placeholder="correo@alumnos.uai.cl"
            className="campo w-full"
          />
        </label>

        <label className="flex w-36 flex-col gap-1 text-xs text-[var(--texto-tenue)]">
          Con qué permiso
          <select name="rol" defaultValue="editor" className="campo w-full">
            <option value="editor">Editor</option>
            <option value="lector">Lector</option>
          </select>
        </label>

        <button disabled={enviando} className="boton boton-principal">
          {enviando ? "Invitando…" : "Invitar"}
        </button>
      </div>
      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
      {estado.mensaje && <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>}
    </form>
  );
}
