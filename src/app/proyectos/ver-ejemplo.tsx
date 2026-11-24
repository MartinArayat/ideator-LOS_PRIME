"use client";

import { useActionState } from "react";
import {
  crearProyectoDeDemostracion,
  type EstadoFormulario,
} from "@/lib/proyectos/acciones";

const INICIAL: EstadoFormulario = { error: null };

/**
 * Atajo para ver un proyecto terminado sin tener que hacer uno.
 *
 * Quien abre casAIdea por primera vez se encuentra con la pantalla vacía:
 * todo lo que la aplicación hace aparece recién después de recorrer seis
 * etapas conversando. Esto entrega una copia completa en un clic, para
 * mirarla, tocarla y borrarla.
 */
export function VerEjemplo({ esElPrimero }: { esElPrimero: boolean }) {
  const [estado, accion, creando] = useActionState(
    () => crearProyectoDeDemostracion(),
    INICIAL,
  );

  return (
    <form action={accion} className="flex flex-col gap-2">
      <div
        className={`flex flex-wrap items-center justify-between gap-4 p-6 ${
          esElPrimero ? "vidrio-alto" : "vidrio"
        }`}
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-medium">¿Prefieres ver uno terminado?</h2>
          <p className="max-w-xl text-sm text-[var(--texto-suave)]">
            Te creamos un proyecto de ejemplo con las seis etapas hechas: modelo de
            datos, API, pantallas, arquitectura y pruebas. Es tuyo, lo puedes
            cambiar o borrar. Los datos son inventados.
          </p>
        </div>

        <button
          disabled={creando}
          className={`boton shrink-0 ${esElPrimero ? "boton-principal" : "boton-secundario"}`}
        >
          {creando ? "Creando…" : "Ver un ejemplo"}
        </button>
      </div>

      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
    </form>
  );
}
