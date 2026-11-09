import type { Etapa2 } from "@/lib/proyectos/etapa2";

const FLECHAS: Record<string, string> = {
  "1-1": "1 ──── 1",
  "1-N": "1 ───< N",
  "N-M": "N >──< M",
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
            <header className="bg-[color-mix(in_oklab,var(--abismo)_45%,transparent)] px-3 py-2">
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
        <div className="flex flex-col gap-1">
          <h4 className="text-sm font-medium">Relaciones</h4>
          <ul className="flex flex-col gap-1 text-sm">
            {etapa2.relaciones.map((relacion, i) => (
              <li key={`${relacion.desde}-${relacion.hacia}-${i}`} className="flex flex-wrap gap-2">
                <span className="font-mono text-xs">
                  {relacion.desde} {FLECHAS[relacion.cardinalidad]} {relacion.hacia}
                </span>
                {relacion.descripcion && (
                  <span className="text-xs text-[var(--texto-tenue)]">{relacion.descripcion}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
