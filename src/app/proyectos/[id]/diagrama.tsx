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
            className="overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700"
          >
            <header className="bg-zinc-100 px-3 py-2 dark:bg-zinc-900">
              <h4 className="font-medium">{entidad.nombre}</h4>
              {entidad.descripcion && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {entidad.descripcion}
                </p>
              )}
            </header>
            <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-900">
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
                  <span className="text-xs text-zinc-500">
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
                  <span className="text-xs text-zinc-500">{relacion.descripcion}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
