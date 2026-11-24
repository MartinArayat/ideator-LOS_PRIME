import type { Atributo, Etapa2 } from "@/lib/proyectos/etapa2";
import type { Modo } from "@/lib/proyectos/modo";

/** Cómo se lee la cardinalidad, en palabras cortas y no en arte ASCII. */
const CARDINALIDAD: Record<string, string> = {
  "1-1": "uno a uno",
  "1-N": "uno a muchos",
  "N-M": "muchos a muchos",
};

/**
 * Representación visual del modelo: una caja por entidad con sus atributos, y
 * las relaciones con su cardinalidad. Sin librerías externas, para no sumar
 * peso ni un punto de falla más.
 */
/**
 * Qué se guarda de cada cosa, dicho en palabras.
 *
 * «texto · obligatorio · único · índice» describe cómo se declara la columna.
 * Quien tiene que revisar si el producto quedó bien definido necesita saber
 * otra cosa: si ese dato siempre va y si se puede repetir. El índice no
 * aparece porque es una decisión de rendimiento y no cambia lo que el
 * producto hace.
 */
function enPalabras(atributo: Atributo): string {
  const partes = [
    atributo.esClavePrimaria ? "lo identifica" : null,
    atributo.referencia ? `apunta a ${atributo.referencia}` : null,
    atributo.obligatorio ? "siempre va" : "puede faltar",
    atributo.unico && !atributo.esClavePrimaria ? "no se repite" : null,
  ].filter(Boolean);

  return partes.join(" · ");
}

function enTecnico(atributo: Atributo): string {
  return [
    atributo.tipo,
    atributo.obligatorio ? "obligatorio" : null,
    atributo.unico ? "único" : null,
    atributo.indice ? "índice" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function Diagrama({ etapa2, modo }: { etapa2: Etapa2; modo: Modo }) {
  if (etapa2.entidades.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {etapa2.entidades.map((entidad) => (
          <article
            key={entidad.nombre}
            className="vidrio-interior overflow-hidden"
          >
            <header className="bg-[color-mix(in_oklab,var(--medianoche)_45%,transparent)] px-3 py-2">
              <h4 className="font-medium">{entidad.nombre}</h4>
              {entidad.descripcion && (
                <p className="text-xs text-[var(--texto-suave)]">
                  {entidad.descripcion}
                </p>
              )}
            </header>
            <ul className="divide-y divide-[var(--vidrio-borde)] text-sm">
              {entidad.atributos.map((atributo) => (
                <li
                  key={atributo.nombre}
                  className="flex items-baseline justify-between gap-2 px-3 py-1.5"
                >
                  <span className="tecnico text-[var(--texto)]">
                    {modo === "tecnico" && atributo.esClavePrimaria && (
                      <span
                        title="Clave primaria"
                        className="mr-1"
                        style={{ color: "var(--alerta)" }}
                      >
                        PK
                      </span>
                    )}
                    {modo === "tecnico" && atributo.referencia && (
                      <span
                        title={`Apunta a ${atributo.referencia}`}
                        className="mr-1"
                        style={{ color: "var(--artico)" }}
                      >
                        FK
                      </span>
                    )}
                    {atributo.nombre}
                  </span>
                  <span className="text-xs text-[var(--texto-tenue)]">
                    {modo === "simple" ? enPalabras(atributo) : enTecnico(atributo)}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {etapa2.relaciones.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium">Relaciones</h4>

          {/* Cada relación en su propia fila alineada: entidad, cardinalidad,
              entidad. Antes era una línea de texto corrida y la descripción se
              iba al renglón siguiente, así que nada quedaba en columna. */}
          <ul className="flex flex-col gap-1.5">
            {etapa2.relaciones.map((relacion, i) => (
              <li
                key={`${relacion.desde}-${relacion.hacia}-${i}`}
                className="vidrio-interior flex flex-col gap-1 px-3 py-2"
              >
                <div className="flex items-center gap-2 text-sm">
                  <span className="truncate font-medium">{relacion.desde}</span>
                  <span className="insignia shrink-0 tracking-normal">
                    {CARDINALIDAD[relacion.cardinalidad]}
                  </span>
                  <span className="truncate font-medium">{relacion.hacia}</span>
                </div>
                {relacion.descripcion && (
                  <p className="text-xs text-[var(--texto-tenue)]">{relacion.descripcion}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
