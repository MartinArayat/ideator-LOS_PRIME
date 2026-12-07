import type { Endpoint, Etapa3 } from "@/lib/proyectos/etapa3";
import type { Modo } from "@/lib/proyectos/modo";
import { mismoRol } from "@/lib/proyectos/roles";

/**
 * La API, escrita para que se entienda sin saber qué es un endpoint.
 *
 * Antes se agrupaba por entidad y cada fila empezaba por el método y la ruta.
 * Eso describe cómo está hecho, no qué hace, y deja la pantalla ilegible para
 * quien no programa, que es justo quien tiene que revisar si el producto
 * quedó bien definido.
 *
 * Ahora se agrupa por quién lo usa y manda la operación en palabras. El
 * método y la ruta siguen ahí, porque son el entregable, pero en segundo
 * plano: quien los necesita los encuentra igual.
 */

const COLOR_METODO: Record<string, string> = {
  GET: "var(--artico)",
  POST: "var(--logro)",
  PUT: "var(--alerta)",
  PATCH: "var(--alerta)",
  DELETE: "var(--peligro)",
};

/** Qué significa cada código, dicho como se lo explicarías a alguien. */
const EN_PALABRAS: Record<number, string> = {
  200: "salió bien",
  201: "se creó",
  204: "salió bien, sin nada que devolver",
  400: "los datos venían mal",
  401: "no ha iniciado sesión",
  403: "tiene sesión, pero no el permiso",
  404: "no existe, o no puede verlo",
  409: "choca con una regla",
  422: "los datos están bien escritos pero rompen una regla",
  500: "falló el servidor",
};

function colorCodigo(codigo: number): string {
  if (codigo < 300) return "var(--logro)";
  if (codigo < 500) return "var(--alerta)";
  return "var(--peligro)";
}

function Parametros({
  titulo,
  items,
  modo,
}: {
  titulo: string;
  items: Endpoint["cuerpo"];
  modo: Modo;
}) {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-[var(--texto-tenue)]">{titulo}</span>
      <ul className="flex flex-col gap-0.5 text-xs">
        {items.map((parametro) => (
          <li key={parametro.nombre}>
            <span className="tecnico text-[var(--texto)]">{parametro.nombre}</span>
            <span className="text-[var(--texto-tenue)]">
              {" "}
              {modo === "tecnico" && `${parametro.tipo} · `}
              {parametro.obligatorio ? "siempre va" : "puede faltar"}
              {parametro.descripcion && ` · ${parametro.descripcion}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Fila({ endpoint, modo }: { endpoint: Endpoint; modo: Modo }) {
  return (
    <details className="group vidrio-interior px-3 py-2">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1">
        {/* El triángulo va a mano: al poner la fila en flex, el navegador
            deja de dibujar el suyo y la fila no parece que se abra. */}
        <span
          aria-hidden
          className="text-[var(--texto-tenue)] transition-transform group-open:rotate-90"
        >
          ▸
        </span>
        <span className="font-medium">{endpoint.operacion || endpoint.ruta}</span>
        {modo === "tecnico" && (
          <span className="tecnico ml-auto shrink-0">
            <span style={{ color: COLOR_METODO[endpoint.metodo] }}>{endpoint.metodo}</span>{" "}
            {endpoint.ruta}
          </span>
        )}
      </summary>

      <div className="flex flex-col gap-3 pt-3">
        <Parametros titulo="Va en la dirección" items={endpoint.parametrosRuta} modo={modo} />
        <Parametros
          titulo="Se puede filtrar por"
          items={endpoint.parametrosConsulta}
          modo={modo}
        />
        <Parametros titulo="Se envía" items={endpoint.cuerpo} modo={modo} />

        {endpoint.respuestas.length > 0 && (
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium text-[var(--texto-tenue)]">
              Qué puede responder
            </span>
            <ul className="flex flex-col gap-0.5 text-xs">
              {endpoint.respuestas.map((respuesta) => (
                <li key={respuesta.codigo}>
                  {modo === "tecnico" && (
                    <>
                      <span
                        className="tecnico font-medium"
                        style={{ color: colorCodigo(respuesta.codigo) }}
                      >
                        {respuesta.codigo}
                      </span>{" "}
                    </>
                  )}
                  <span className="text-[var(--texto-suave)]">{respuesta.descripcion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}

/**
 * Leyenda de códigos.
 *
 * Solo aparecen los que esta API usa de verdad, y una sola vez. Repetir la
 * explicación en cada respuesta sería ruido; no ponerla en ninguna parte deja
 * la pantalla en jerga.
 */
function Leyenda({ codigos }: { codigos: number[] }) {
  if (codigos.length === 0) return null;

  return (
    <div className="caja-aviso flex flex-col gap-1">
      <span className="text-xs font-medium text-[var(--texto)]">Qué quiere decir cada número</span>
      <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[var(--texto-suave)]">
        {codigos.map((codigo) => (
          <li key={codigo}>
            <span className="tecnico font-medium" style={{ color: colorCodigo(codigo) }}>
              {codigo}
            </span>{" "}
            {EN_PALABRAS[codigo] ?? "respuesta del servidor"}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Agrupa por quién usa cada operación.
 *
 * Un endpoint que dos roles comparten aparece en los dos grupos, a propósito:
 * la pregunta que esta pantalla responde es «qué puede hacer un estudiante», y
 * una respuesta incompleta por no repetir una fila no sirve.
 *
 * Los nombres se llevan al que declaró la etapa 1 antes de agrupar. Las dos
 * mitades de la API los escriben distinto: los endpoints del CRUD quedan con
 * el nombre del proyecto porque «aplicarRoles» los traduce, y los de negocio
 * con el que escribió el modelo, que suele ser más corto. El proyecto ya los
 * considera el mismo rol, así que agrupar por el texto literal partía a
 * «Cuidador colaborador» y «colaborador» en dos grupos y la pantalla mostraba
 * siete roles donde el producto tiene cuatro.
 */
export function porRol(
  endpoints: Endpoint[],
  rolesDelProyecto: string[] = [],
): Map<string, Endpoint[]> {
  const grupos = new Map<string, Endpoint[]>();

  const comoLoLlamaElProyecto = (rol: string) =>
    rolesDelProyecto.find((propio) => mismoRol(propio, rol)) ?? rol;

  for (const endpoint of endpoints) {
    const roles =
      endpoint.rolesPermitidos.length > 0
        ? endpoint.rolesPermitidos.map(comoLoLlamaElProyecto)
        : [endpoint.requiereAutenticacion ? "Cualquiera con sesión" : "Sin iniciar sesión"];

    for (const rol of new Set(roles)) {
      grupos.set(rol, [...(grupos.get(rol) ?? []), endpoint]);
    }
  }

  return grupos;
}

export function Endpoints({
  etapa3,
  modo,
  roles = [],
}: {
  etapa3: Etapa3;
  modo: Modo;
  roles?: string[];
}) {
  if (etapa3.endpoints.length === 0) return null;

  const grupos = porRol(etapa3.endpoints, roles);
  const compartidos = [...grupos.values()].reduce((suma, lista) => suma + lista.length, 0);

  const codigos = [
    ...new Set(etapa3.endpoints.flatMap((e) => e.respuestas.map((r) => r.codigo))),
  ].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-5">
      {[...grupos.entries()].map(([rol, endpoints]) => (
        <section key={rol} className="flex flex-col gap-2">
          <h4 className="flex items-baseline gap-2 text-sm font-medium">
            Lo que puede hacer: {rol}
            <span className="text-xs font-normal text-[var(--texto-tenue)]">
              {endpoints.length} {endpoints.length === 1 ? "operación" : "operaciones"}
            </span>
          </h4>

          <div className="flex flex-col gap-2">
            {endpoints.map((endpoint) => (
              <Fila
                key={`${rol}-${endpoint.metodo}-${endpoint.ruta}`}
                endpoint={endpoint}
                modo={modo}
              />
            ))}
          </div>
        </section>
      ))}

      {compartidos > etapa3.endpoints.length && (
        <p className="text-xs text-[var(--texto-tenue)]">
          Son {etapa3.endpoints.length} operaciones distintas. Las que dos roles comparten
          aparecen en los dos grupos.
        </p>
      )}

      {modo === "tecnico" && <Leyenda codigos={codigos} />}

      {etapa3.notas && <p className="text-sm text-[var(--texto-suave)]">{etapa3.notas}</p>}
    </div>
  );
}
