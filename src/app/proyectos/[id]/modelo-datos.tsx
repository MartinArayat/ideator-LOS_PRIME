"use client";

import { useActionState } from "react";
import {
  aprobarModelo,
  guardarModelo,
  proponerModelo,
  type EstadoEtapa2,
} from "@/lib/proyectos/etapa2-accion";
import { entidadesATexto, relacionesATexto } from "@/lib/proyectos/etapa2-texto";
import type { Etapa2 } from "@/lib/proyectos/etapa2";

const INICIAL: EstadoEtapa2 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa2 }) {
  if (estado.error) return <p className="text-sm text-red-600">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-green-600">{estado.mensaje}</p>;
  return null;
}

export function Proponer({
  proyectoId,
  yaExiste,
}: {
  proyectoId: string;
  yaExiste: boolean;
}) {
  const [estado, accion, generando] = useActionState(proponerModelo, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={generando}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {generando
          ? "Generando…"
          : yaExiste
            ? "Volver a generar el modelo"
            : "Generar el modelo de datos"}
      </button>
      {yaExiste && (
        <p className="text-xs text-zinc-500">
          Volver a generar reemplaza el modelo actual y pierde tus correcciones.
        </p>
      )}
      <Aviso estado={estado} />
    </form>
  );
}

export function EditorModelo({
  proyectoId,
  etapa2,
}: {
  proyectoId: string;
  etapa2: Etapa2;
}) {
  const [estado, accion, guardando] = useActionState(guardarModelo, INICIAL);

  // Los textarea no son controlados, así que conservan lo que tienen en el DOM
  // aunque el modelo cambie. Al volver a generar, el editor seguía mostrando el
  // modelo anterior, y guardar desde ahí lo escribía encima del nuevo. La clave
  // los vuelve a montar cuando el contenido cambia.
  const textoEntidades = entidadesATexto(etapa2.entidades);
  const textoRelaciones = relacionesATexto(etapa2.relaciones);

  return (
    <details>
      <summary className="cursor-pointer text-sm text-zinc-600 dark:text-zinc-400">
        Editar el modelo
      </summary>

      <form action={accion} className="flex flex-col gap-3 pt-3">
        <input type="hidden" name="proyectoId" value={proyectoId} />

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Explicación del modelo</span>
          <textarea
            name="explicacion"
            key={etapa2.explicacion}
            rows={3}
            defaultValue={etapa2.explicacion}
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Entidades</span>
          <textarea
            name="entidades"
            key={textoEntidades}
            rows={14}
            defaultValue={textoEntidades}
            className="rounded-md border border-zinc-300 px-3 py-2 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950"
          />
          <span className="text-xs text-zinc-500">
            Una entidad por bloque, empezando con <code># Nombre: descripción</code>. Cada
            atributo en una línea: <code>nombre | tipo | pk, fk:Entidad, obligatorio, unico, indice</code>
          </span>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Relaciones</span>
          <textarea
            name="relaciones"
            key={textoRelaciones}
            rows={5}
            defaultValue={textoRelaciones}
            className="rounded-md border border-zinc-300 px-3 py-2 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950"
          />
          <span className="text-xs text-zinc-500">
            Una por línea: <code>Entidad -&gt; Entidad | 1-1, 1-N o N-M | descripción</code>
          </span>
        </label>

        <Aviso estado={estado} />

        <div className="flex gap-2">
          <button
            disabled={guardando}
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {guardando ? "Guardando…" : "Guardar cambios"}
          </button>
          <button
            type="button"
            onClick={(evento) => {
              evento.currentTarget.closest("details")?.removeAttribute("open");
            }}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Cerrar
          </button>
        </div>
      </form>
    </details>
  );
}

export function Aprobar({
  proyectoId,
  puedeAprobar,
}: {
  proyectoId: string;
  puedeAprobar: boolean;
}) {
  const [estado, accion, aprobando] = useActionState(aprobarModelo, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={aprobando || !puedeAprobar}
        className="self-start rounded-md border border-zinc-900 px-3 py-1.5 text-sm font-medium transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-100 dark:hover:bg-zinc-900"
      >
        {aprobando ? "Aprobando…" : "Aprobar modelo"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}
