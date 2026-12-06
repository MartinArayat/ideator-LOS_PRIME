"use client";

import { useActionState } from "react";
import {
  aprobarApi,
  asignarPermisosAccion,
  generarApi,
  type EstadoEtapa3,
} from "@/lib/proyectos/etapa3-accion";

const INICIAL: EstadoEtapa3 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa3 }) {
  if (estado.error) return <p className="text-sm text-[var(--peligro)]">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>;
  return null;
}

export function GenerarApi({ proyectoId, yaExiste }: { proyectoId: string; yaExiste: boolean }) {
  const [estado, accion, generando] = useActionState(generarApi, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={generando}
        className="boton boton-principal self-start"
      >
        {generando
          ? "Generando…"
          : yaExiste
            ? "Volver a generar la API"
            : "Especificar la API"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

/**
 * Los permisos del CRUD, en su propio botón.
 *
 * Es una segunda llamada al modelo y va en su propia petición: encadenada
 * detrás de la generación, con un caso grande se comía lo que quedara del
 * tiempo y arrastraba a la primera, que ya se había pagado.
 */
export function AsignarPermisos({
  proyectoId,
  sinPermisos,
}: {
  proyectoId: string;
  /** Cuántos endpoints piden sesión y no dicen qué rol puede usarlos. */
  sinPermisos: number;
}) {
  const [estado, accion, asignando] = useActionState(asignarPermisosAccion, INICIAL);

  if (sinPermisos === 0) return null;

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button disabled={asignando} className="boton boton-secundario self-start">
        {asignando ? "Asignando permisos…" : `Asignar los permisos (${sinPermisos})`}
      </button>
      <p className="text-xs text-[var(--texto-tenue)]">
        El CRUD lo deriva el código del modelo de datos, y de ahí no se deduce
        quién puede borrar qué: eso es una regla de negocio.
      </p>
      <Aviso estado={estado} />
    </form>
  );
}

export function AprobarApi({
  proyectoId,
  puedeAprobar,
}: {
  proyectoId: string;
  puedeAprobar: boolean;
}) {
  const [estado, accion, aprobando] = useActionState(aprobarApi, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={aprobando || !puedeAprobar}
        className="boton boton-secundario self-start"
      >
        {aprobando ? "Aprobando…" : "Aprobar especificación"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}
