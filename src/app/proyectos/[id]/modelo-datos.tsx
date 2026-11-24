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
  if (estado.error) return <p className="text-sm text-[var(--peligro)]">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>;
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
        className="boton boton-principal self-start"
      >
        {generando
          ? "Generando…"
          : yaExiste
            ? "Volver a generar el modelo"
            : "Generar el modelo de datos"}
      </button>
      {yaExiste && (
        <p className="text-xs text-[var(--texto-tenue)]">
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
      <summary className="cursor-pointer text-sm text-[var(--texto-suave)] transition hover:text-[var(--texto)]">
        Editar el modelo
      </summary>

      <form action={accion} className="flex flex-col gap-3 pt-3">
        <input type="hidden" name="proyectoId" value={proyectoId} />

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--texto-suave)]">Explicación del modelo</span>
          <textarea
            name="explicacion"
            key={etapa2.explicacion}
            rows={3}
            defaultValue={etapa2.explicacion}
            className="campo w-full"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--texto-suave)]">Entidades</span>
          <textarea
            name="entidades"
            key={textoEntidades}
            rows={14}
            defaultValue={textoEntidades}
            className="campo tecnico w-full"
          />
          <span className="text-xs text-[var(--texto-tenue)]">
            Una entidad por bloque, empezando con <code># Nombre: descripción</code>. Cada
            atributo en una línea: <code>nombre | tipo | pk, fk:Entidad, obligatorio, unico, indice</code>
          </span>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--texto-suave)]">Relaciones</span>
          <textarea
            name="relaciones"
            key={textoRelaciones}
            rows={5}
            defaultValue={textoRelaciones}
            className="campo tecnico w-full"
          />
          <span className="text-xs text-[var(--texto-tenue)]">
            Una por línea: <code>Entidad -&gt; Entidad | 1-1, 1-N o N-M | descripción</code>
          </span>
        </label>

        <Aviso estado={estado} />

        <div className="flex gap-2">
          <button
            disabled={guardando}
            className="boton boton-principal"
          >
            {guardando ? "Guardando…" : "Guardar cambios"}
          </button>
          <button
            type="button"
            onClick={(evento) => {
              evento.currentTarget.closest("details")?.removeAttribute("open");
            }}
            className="boton boton-secundario"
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
        className="boton boton-secundario self-start"
      >
        {aprobando ? "Aprobando…" : "Aprobar modelo"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}
