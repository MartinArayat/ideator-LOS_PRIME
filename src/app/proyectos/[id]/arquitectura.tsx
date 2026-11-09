"use client";

import { useActionState } from "react";
import {
  aprobarArquitectura,
  elegirReceta,
  recomendarArquitecturaAccion,
  type EstadoEtapa5,
} from "@/lib/proyectos/etapa5-accion";
import { CATALOGO, recetasDe } from "@/lib/proyectos/catalogo-arquitectura";
import { DIMENSIONES, type Etapa5, type Receta } from "@/lib/proyectos/etapa5";

const INICIAL: EstadoEtapa5 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa5 }) {
  if (estado.error) return <p className="text-sm text-red-600">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-green-600">{estado.mensaje}</p>;
  return null;
}

export function Recomendar({
  proyectoId,
  yaExiste,
}: {
  proyectoId: string;
  yaExiste: boolean;
}) {
  const [estado, accion, generando] = useActionState(recomendarArquitecturaAccion, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={generando}
        className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {generando
          ? "Recomendando…"
          : yaExiste
            ? "Volver a recomendar"
            : "Recomendar la arquitectura"}
      </button>
      {yaExiste && (
        <p className="text-xs text-zinc-500">
          Volver a recomendar reemplaza las recetas elegidas.
        </p>
      )}
      <Aviso estado={estado} />
    </form>
  );
}

function Tecnologias({ receta }: { receta: Receta }) {
  return (
    <ul className="flex flex-wrap gap-1">
      {receta.tecnologias.map((tecnologia) => (
        <li
          key={tecnologia.nombre}
          title={tecnologia.responsabilidad}
          className="rounded-md border border-zinc-300 px-2 py-0.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
        >
          {tecnologia.nombre}
        </li>
      ))}
    </ul>
  );
}

function Elegir({
  proyectoId,
  dimension,
  receta,
}: {
  proyectoId: string;
  dimension: string;
  receta: Receta;
}) {
  const [estado, accion, guardando] = useActionState(elegirReceta, INICIAL);

  return (
    <form action={accion}>
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <input type="hidden" name="dimension" value={dimension} />
      <input type="hidden" name="receta" value={receta.id} />
      <button
        disabled={guardando}
        className="text-xs text-zinc-600 underline underline-offset-2 transition hover:text-zinc-900 disabled:opacity-60 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        {guardando ? "Eligiendo…" : "Elegir esta"}
      </button>
      <Aviso estado={estado} />
    </form>
  );
}

/**
 * La arquitectura se compone: una receta por dimensión.
 *
 * La recomendada se marca, pero la elegida es la que manda. Lo que decide no
 * son las tecnologías sino el "cuándo conviene" y el "cuándo no", así que van
 * en la tarjeta y no escondidos detrás de un clic.
 */
export function Arquitectura({
  proyectoId,
  etapa5,
  soloLectura,
}: {
  proyectoId: string;
  etapa5: Etapa5;
  soloLectura: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      {DIMENSIONES.map((dimension) => {
        const elegidaId = etapa5.seleccion[dimension.clave];
        const recomendadaId = etapa5.recomendadas[dimension.clave];
        const justificacion = etapa5.justificaciones[dimension.clave];
        const elegida = CATALOGO.find((receta) => receta.id === elegidaId);

        return (
          <section key={dimension.clave} className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">{dimension.titulo}</h3>

            {elegida && justificacion && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{justificacion}</p>
            )}

            <ul className="grid gap-2 sm:grid-cols-2">
              {recetasDe(dimension.clave).map((receta) => {
                const esElegida = receta.id === elegidaId;

                return (
                  <li
                    key={receta.id}
                    className={`flex flex-col gap-2 rounded-lg border p-3 ${
                      esElegida
                        ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-900"
                        : "border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium">{receta.nombre}</span>
                      <span className="flex shrink-0 gap-1">
                        {receta.id === recomendadaId && (
                          <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            Recomendada
                          </span>
                        )}
                        {esElegida && (
                          <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white dark:bg-zinc-100 dark:text-zinc-900">
                            Elegida
                          </span>
                        )}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {receta.descripcion}
                    </p>

                    <dl className="flex flex-col gap-1 text-xs text-zinc-500">
                      <div>
                        <dt className="inline font-medium">Conviene cuando: </dt>
                        <dd className="inline">{receta.usarCuando}</dd>
                      </div>
                      <div>
                        <dt className="inline font-medium">No cuando: </dt>
                        <dd className="inline">{receta.evitarCuando}</dd>
                      </div>
                    </dl>

                    <Tecnologias receta={receta} />

                    {!soloLectura && !esElegida && (
                      <Elegir
                        proyectoId={proyectoId}
                        dimension={dimension.clave}
                        receta={receta}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function AprobarArquitectura({
  proyectoId,
  puedeAprobar,
}: {
  proyectoId: string;
  puedeAprobar: boolean;
}) {
  const [estado, accion, guardando] = useActionState(aprobarArquitectura, INICIAL);

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button
        disabled={guardando || !puedeAprobar}
        className="self-start rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        {guardando ? "Aprobando…" : "Aprobar arquitectura"}
      </button>
      {!puedeAprobar && (
        <p className="text-xs text-zinc-500">
          Primero hay que resolver los problemas de la arquitectura.
        </p>
      )}
      <Aviso estado={estado} />
    </form>
  );
}
