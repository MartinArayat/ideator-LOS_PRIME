import type { Etapa2 } from "@/lib/proyectos/etapa2";
import { TIPOS_DE_PRUEBA, type Etapa6 } from "@/lib/proyectos/etapa6";

/**
 * El plan de pruebas y los datos de prueba, para leerlos.
 *
 * Son dos cosas distintas y se muestran distinto: los casos son una lista
 * que se recorre, y los datos son tablas que hay que poder comparar con el
 * modelo de la etapa 2. Ponerlos con la misma forma los confundiría.
 */

const COLOR_POR_TIPO: Record<string, string> = {
  unitaria: "insignia",
  integracion: "insignia",
  e2e: "insignia insignia-logro",
};

export function PlanDePruebas({ etapa6 }: { etapa6: Etapa6 }) {
  if (etapa6.casos.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      {TIPOS_DE_PRUEBA.map((tipo) => {
        const casos = etapa6.casos.filter((caso) => caso.tipo === tipo.clave);
        if (casos.length === 0) return null;

        return (
          <section key={tipo.clave} className="flex flex-col gap-2">
            <h4 className="flex items-baseline gap-2 text-sm font-medium">
              {tipo.titulo}
              <span className="text-xs text-[var(--texto-tenue)]">
                {casos.length} {casos.length === 1 ? "caso" : "casos"}
              </span>
            </h4>

            <ul className="flex flex-col gap-2">
              {casos.map((caso) => (
                <li key={caso.titulo} className="vidrio-interior flex flex-col gap-1 p-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">{caso.titulo}</span>
                    {caso.endpoint && (
                      <code className="tecnico shrink-0">{caso.endpoint}</code>
                    )}
                  </div>
                  {caso.queVerifica && (
                    <p className="text-sm text-[var(--texto-suave)]">{caso.queVerifica}</p>
                  )}
                  {caso.porQue && (
                    <p className="text-sm text-[var(--texto-tenue)]">{caso.porQue}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/**
 * Los datos de prueba, una tabla por entidad.
 *
 * Las columnas salen del modelo y no de las filas: así se ve cuándo falta un
 * atributo, que leyendo solo las filas pasaría desapercibido.
 */
export function DatosDePrueba({ etapa6, etapa2 }: { etapa6: Etapa6; etapa2: Etapa2 }) {
  if (etapa6.datos.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      {etapa6.datos.map((conjunto) => {
        const entidad = etapa2.entidades.find(
          (otra) => otra.nombre.toLowerCase() === conjunto.entidad.toLowerCase(),
        );
        const columnas = entidad
          ? entidad.atributos.map((atributo) => atributo.nombre)
          : [...new Set(conjunto.filas.flatMap((fila) => Object.keys(fila)))];

        return (
          <section key={conjunto.entidad} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h4 className="text-sm font-medium">{conjunto.entidad}</h4>
              <span className="text-xs text-[var(--texto-tenue)]">
                {conjunto.filas.length}{" "}
                {conjunto.filas.length === 1 ? "fila" : "filas"}
              </span>
            </div>
            {conjunto.nota && (
              <p className="text-sm text-[var(--texto-suave)]">{conjunto.nota}</p>
            )}

            <div className="vidrio-interior overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--vidrio-borde)]">
                    {columnas.map((columna) => (
                      <th
                        key={columna}
                        className="tecnico px-3 py-2 font-medium text-[var(--texto)]"
                      >
                        {columna}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {conjunto.filas.map((fila, indice) => (
                    <tr
                      key={indice}
                      className="border-b border-[var(--vidrio-borde)] last:border-0"
                    >
                      {columnas.map((columna) => (
                        <td key={columna} className="px-3 py-2 text-[var(--texto-suave)]">
                          {fila[columna] ?? (
                            <span className="text-[var(--peligro)]">falta</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Cómo se corren las pruebas: lo primero que busca quien recibe el proyecto. */
export function ComoSeCorren({ etapa6 }: { etapa6: Etapa6 }) {
  if (!etapa6.marco && !etapa6.comando) return null;

  return (
    <div className="vidrio flex flex-col gap-3 p-4">
      <h3 className="text-sm font-medium">Cómo se corren</h3>

      <dl className="flex flex-col gap-2 text-sm">
        {etapa6.marco && (
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 text-[var(--texto-tenue)]">Marco</dt>
            <dd>{etapa6.marco}</dd>
          </div>
        )}
        {etapa6.comando && (
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 text-[var(--texto-tenue)]">Comando</dt>
            <dd>
              <code className="tecnico">{etapa6.comando}</code>
            </dd>
          </div>
        )}
        {etapa6.ubicacion && (
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 text-[var(--texto-tenue)]">Archivos</dt>
            <dd className="text-[var(--texto-suave)]">{etapa6.ubicacion}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

/** Las alternativas que se consideraron, con cuál se recomendó y por qué. */
export function OpcionesDeMarco({ etapa6 }: { etapa6: Etapa6 }) {
  if (etapa6.opciones.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2">
      {etapa6.opciones.map((opcion) => (
        <li
          key={opcion.nombre}
          className={`flex flex-col gap-1 p-3 ${
            opcion.nombre === etapa6.marco ? "vidrio-interior vidrio-activo" : "vidrio-interior"
          }`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium">{opcion.nombre}</span>
            <span className="flex shrink-0 gap-2">
              {opcion.recomendada && (
                <span className={COLOR_POR_TIPO.e2e}>Recomendada</span>
              )}
              {opcion.nombre === etapa6.marco && <span className="insignia">Elegida</span>}
            </span>
          </div>
          {opcion.porQue && (
            <p className="text-sm text-[var(--texto-suave)]">{opcion.porQue}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
