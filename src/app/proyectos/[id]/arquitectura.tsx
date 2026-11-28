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
        const ajuste = etapa5.ajustes[dimension.clave];
        const senales = etapa5.senales[dimension.clave] ?? [];

        return (
          <section key={dimension.clave} className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">{dimension.titulo}</h3>

            {elegida && justificacion && (
              <p className="text-sm text-[var(--texto-suave)]">{justificacion}</p>
            )}

            <Ajuste
              valor={ajuste}
              senales={senales}
              vigente={Boolean(recomendadaId) && elegidaId === recomendadaId}
            />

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
