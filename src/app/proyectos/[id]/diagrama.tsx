import type { Etapa2 } from "@/lib/proyectos/etapa2";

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
export function Diagrama({ etapa2 }: { etapa2: Etapa2 }) {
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
                  <span className="font-mono text-xs">
                    {atributo.esClavePrimaria && (
                      <span title="Clave primaria" className="mr-1 text-amber-600">
                        PK
                      </span>
                    )}
                    {atributo.referencia && (
                      <span title={`Apunta a ${atributo.referencia}`} className="mr-1 text-sky-600">
                        FK
                      </span>
                    )}
                    {atributo.nombre}
                  </span>
                  <span className="text-xs text-[var(--texto-tenue)]">
                    {atributo.tipo}
                    {atributo.obligatorio && " · obligatorio"}
                    {atributo.unico && " · único"}
                    {atributo.indice && " · índice"}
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
