"use client";

import { useActionState } from "react";
import { guardarNombre, type EstadoPerfil } from "@/lib/proyectos/perfil-accion";

const INICIAL: EstadoPerfil = { error: null };

/**
 * Con qué nombre te ve el resto del equipo.
 *
 * Vive en los ajustes del proyecto y no en una pantalla de perfil aparte
 * porque es ahí donde se ve la lista de participantes y el historial, que es
 * justo donde el nombre aparece y donde uno nota que falta.
 */
export function MiNombre({ nombre }: { nombre: string | null }) {
  const [estado, accion, guardando] = useActionState(guardarNombre, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">Tu nombre</h2>
        <p className="text-xs text-[var(--texto-tenue)]">
          Con este nombre apareces en la lista de participantes y en el
          historial. Si lo dejas vacío, se usa la parte de tu correo anterior
          a la arroba.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          name="nombre"
          defaultValue={nombre ?? ""}
          maxLength={60}
          placeholder="Cómo quieres que te vean"
          className="campo w-full sm:w-80"
        />
        <button disabled={guardando} className="boton boton-secundario shrink-0">
          {guardando ? "Guardando…" : "Guardar"}
        </button>
      </div>

      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
      {estado.mensaje && !estado.error && (
        <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>
      )}
    </form>
  );
}
