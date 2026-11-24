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
  if (estado.error) return <p className="text-sm text-[var(--peligro)]">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>;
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
        className="boton boton-principal self-start"
      >
        {generando
          ? "Recomendando…"
          : yaExiste
            ? "Volver a recomendar"
            : "Recomendar la arquitectura"}
      </button>
      {yaExiste && (
        <p className="text-xs text-[var(--texto-tenue)]">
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
          className="insignia normal-case tracking-normal"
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
        className="boton boton-tenue text-xs underline underline-offset-4"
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
              <p className="text-sm text-[var(--texto-suave)]">{justificacion}</p>
            )}

            <ul className="grid gap-2 sm:grid-cols-2">
              {recetasDe(dimension.clave).map((receta) => {
                const esElegida = receta.id === elegidaId;

                return (
                  <li
                    key={receta.id}
                    className={`vidrio-tarjeta flex flex-col gap-2 p-4 ${
                      esElegida ? "vidrio-activo" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium">{receta.nombre}</span>
                      <span className="flex shrink-0 gap-1">
                        {receta.id === recomendadaId && (
                          <span className="insignia">
                            Recomendada
                          </span>
                        )}
                        {esElegida && (
                          <span className="insignia insignia-fuerte">
                            Elegida
                          </span>
                        )}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--texto-suave)]">
                      {receta.descripcion}
                    </p>

                    <dl className="flex flex-col gap-1 text-xs text-[var(--texto-tenue)]">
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
        className="boton boton-secundario self-start"
      >
        {guardando ? "Aprobando…" : "Aprobar arquitectura"}
      </button>
      {!puedeAprobar && (
        <p className="text-xs text-[var(--texto-tenue)]">
          Primero hay que resolver los problemas de la arquitectura.
        </p>
      )}
      <Aviso estado={estado} />
    </form>
  );
}
