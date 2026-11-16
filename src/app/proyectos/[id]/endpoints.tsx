import type { Endpoint, Etapa3 } from "@/lib/proyectos/etapa3";

const COLOR_METODO: Record<string, string> = {
  GET: "text-sky-600",
  POST: "text-green-600",
  PUT: "text-amber-600",
  PATCH: "text-amber-600",
  DELETE: "text-red-600",
};

function colorCodigo(codigo: number): string {
  if (codigo < 300) return "text-green-600";
  if (codigo < 500) return "text-amber-600";
  return "text-red-600";
}

function Parametros({ titulo, items }: { titulo: string; items: Endpoint["cuerpo"] }) {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-[var(--texto-tenue)]">{titulo}</span>
      <ul className="flex flex-col gap-0.5 text-xs">
        {items.map((parametro) => (
          <li key={parametro.nombre} className="font-mono">
            {parametro.nombre}
            <span className="text-[var(--texto-tenue)]">
              {" "}
              {parametro.tipo}
              {parametro.obligatorio ? " · obligatorio" : " · opcional"}
              {parametro.descripcion && ` · ${parametro.descripcion}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Lista la especificación de la API agrupada por entidad. */
export function Endpoints({ etapa3 }: { etapa3: Etapa3 }) {
  if (etapa3.endpoints.length === 0) return null;

  const grupos = new Map<string, Endpoint[]>();
  for (const endpoint of etapa3.endpoints) {
    const clave = endpoint.entidad ?? "Generales";
    grupos.set(clave, [...(grupos.get(clave) ?? []), endpoint]);
  }

  return (
    <div className="flex flex-col gap-4">
      {[...grupos.entries()].map(([entidad, endpoints]) => (
        <div key={entidad} className="flex flex-col gap-2">
          <h4 className="text-sm font-medium">{entidad}</h4>

          {endpoints.map((endpoint) => (
            <details
              key={`${endpoint.metodo}-${endpoint.ruta}`}
              className="vidrio-interior px-3 py-2"
            >
              <summary className="cursor-pointer text-sm">
                <span className={`font-mono font-medium ${COLOR_METODO[endpoint.metodo] ?? ""}`}>
                  {endpoint.metodo}
                </span>{" "}
                <span className="font-mono">{endpoint.ruta}</span>
                <span className="ml-2 text-[var(--texto-tenue)]">{endpoint.operacion}</span>
              </summary>

              <div className="flex flex-col gap-3 pt-3">
                {endpoint.rolesPermitidos.length > 0 && (
                  <p className="text-xs text-[var(--texto-tenue)]">
                    Roles permitidos: {endpoint.rolesPermitidos.join(", ")}
                  </p>
                )}

                <Parametros titulo="Parámetros de ruta" items={endpoint.parametrosRuta} />
                <Parametros titulo="Parámetros de consulta" items={endpoint.parametrosConsulta} />
                <Parametros titulo="Cuerpo" items={endpoint.cuerpo} />

                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-[var(--texto-tenue)]">Respuestas</span>
                  <ul className="flex flex-col gap-0.5 text-xs">
                    {endpoint.respuestas.map((respuesta) => (
                      <li key={respuesta.codigo}>
                        <span className={`font-mono font-medium ${colorCodigo(respuesta.codigo)}`}>
                          {respuesta.codigo}
                        </span>{" "}
                        <span className="text-[var(--texto-tenue)]">{respuesta.descripcion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </details>
          ))}
        </div>
      ))}

      {etapa3.notas && (
        <p className="text-sm text-[var(--texto-suave)]">{etapa3.notas}</p>
      )}
    </div>
  );
}
