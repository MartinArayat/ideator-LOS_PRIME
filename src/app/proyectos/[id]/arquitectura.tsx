"use client";

import { useActionState } from "react";
import {
  aprobarArquitectura,
  elegirReceta,
  recomendarArquitecturaAccion,
  type EstadoEtapa5,
} from "@/lib/proyectos/etapa5-accion";
import {
  buscarOpcion,
  DIMENSIONES,
  opcionesDe,
  type Etapa5,
  type Receta,
} from "@/lib/proyectos/etapa5";

const INICIAL: EstadoEtapa5 = { error: null };

function Aviso({ estado }: { estado: EstadoEtapa5 }) {
  if (estado.error) return <p className="text-sm text-[var(--peligro)]">{estado.error}</p>;
  if (estado.mensaje) return <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>;
  return null;
}

export function Recomendar({
  proyectoId,
  siguiente,
  listas,
  total,
}: {
  proyectoId: string;
  /** El título de la dimensión que toca, o null si ya están las cuatro. */
  siguiente: string | null;
  listas: number;
  total: number;
}) {
  const [estado, accion, generando] = useActionState(recomendarArquitecturaAccion, INICIAL);

  if (!siguiente) return null;

  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="proyectoId" value={proyectoId} />
      <button disabled={generando} className="boton boton-principal self-start">
        {generando ? `Pensando ${siguiente.toLowerCase()}…` : `Proponer ${siguiente.toLowerCase()}`}
      </button>

      {/* Una dimensión por vez, y se dice. Pedir las cuatro juntas pasaba del
          límite de tiempo del despliegue y se perdía la llamada entera. */}
      <p className="text-xs text-[var(--texto-tenue)]">
        {listas === 0
          ? `La arquitectura se propone de a una dimensión, para que cada una se guarde apenas esté. Son ${total}.`
          : `Van ${listas} de ${total}. Lo propuesto ya quedó guardado.`}
      </p>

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
 * Qué tan bien calza una recomendación con este producto.
 *
 * Va con las señales al lado, siempre. Un número suelto no se puede discutir:
 * «87» no dice nada hasta que se lee que lo sustentan la regla de unicidad,
 * los tres roles y lo que el equipo ya sabe hacer.
 */
function Ajuste({
  valor,
  senales,
  vigente,
}: {
  valor: number | null;
  senales: string[];
  /** Si el equipo sigue con la receta recomendada. Si no, el número ya no habla de lo que hay. */
  vigente: boolean;
}) {
  if (valor === null) return null;

  const tono =
    valor >= 90
      ? "var(--logro)"
      : valor >= 70
        ? "var(--artico)"
        : valor >= 50
          ? "var(--alerta)"
          : "var(--peligro)";

  return (
    <div className="vidrio-interior flex flex-col gap-2 p-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium text-[var(--texto-tenue)]">
          Ajuste de la recomendación
        </span>
        <span
          className="text-sm tabular-nums"
          style={{ color: vigente ? tono : "var(--texto-tenue)" }}
        >
          {valor}/100
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Ajuste de la recomendación con este producto"
        aria-valuenow={valor}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--medianoche)_60%,transparent)]"
      >
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${valor}%`,
            background: vigente ? tono : "var(--texto-tenue)",
          }}
        />
      </div>

      {senales.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-xs text-[var(--texto-suave)]">
          {senales.map((senal) => (
            <li key={senal}>· {senal}</li>
          ))}
        </ul>
      )}

      {!vigente && (
        <p className="text-xs text-[var(--texto-tenue)]">
          El equipo eligió otra receta, así que este número ya no habla de lo
          que está sobre la mesa.
        </p>
      )}
    </div>
  );
}

/**
 * La arquitectura se compone: una receta por dimensión.
 *
 * La recomendada se marca, pero la elegida es la que manda. Lo que decide no
 * son las tecnologías sino el "cuándo conviene" y el "cuándo no", así que van
 * en la tarjeta y no escondidos detrás de un clic.
 *
 * Las opciones salen del proyecto y no de un catálogo del repositorio: las
 * escribió el agente para este producto. Por eso cada dimensión puede tener
 * dos o tres alternativas distintas en cada proyecto, y por eso la tarjeta de
 * la recomendada explica por qué esa y no las otras.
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
  if (etapa5.opciones.length === 0) {
    return (
      <p className="m-auto max-w-sm text-center text-sm text-[var(--texto-tenue)]">
        Las opciones de arquitectura aparecen acá en cuanto el arquitecto las
        proponga para este producto.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {DIMENSIONES.map((dimension) => {
        const alternativas = opcionesDe(etapa5, dimension.clave);
        if (alternativas.length === 0) return null;

        const elegidaId = etapa5.seleccion[dimension.clave];
        const recomendadaId = etapa5.recomendadas[dimension.clave];
        const elegida = buscarOpcion(etapa5, elegidaId);

        return (
          <section key={dimension.clave} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-medium">{dimension.titulo}</h3>
              <span className="text-xs text-[var(--texto-tenue)]">
                {alternativas.length}{" "}
                {alternativas.length === 1 ? "opción propuesta" : "opciones propuestas"}
              </span>
            </div>

            {/* Por qué la recomendada y no las otras. Es lo que un catálogo
                fijo no podía dar: las alternativas eran siempre las mismas. */}
            {elegida?.porQueEstaYNoOtra && (
              <p className="text-sm text-[var(--texto-suave)]">
                {elegida.porQueEstaYNoOtra}
              </p>
            )}

            {elegida && (
              <Ajuste valor={elegida.ajuste} senales={elegida.senales} vigente />
            )}

            <ul className="grid gap-2 sm:grid-cols-2">
              {alternativas.map((receta) => {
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
                      <span className="flex shrink-0 items-center gap-1">
                        {receta.ajuste !== null && (
                          <span className="insignia tabular-nums">{receta.ajuste}</span>
                        )}
                        {receta.id === recomendadaId && (
                          <span className="insignia">Recomendada</span>
                        )}
                        {esElegida && (
                          <span className="insignia insignia-fuerte">Elegida</span>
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

                    {receta.senales.length > 0 && !esElegida && (
                      <ul className="flex flex-col gap-0.5 text-xs text-[var(--texto-tenue)]">
                        {receta.senales.map((senal) => (
                          <li key={senal}>· {senal}</li>
                        ))}
                      </ul>
                    )}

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
