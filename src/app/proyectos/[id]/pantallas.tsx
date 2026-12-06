import type { Etapa3 } from "@/lib/proyectos/etapa3";
import { SITUACIONES, type Elemento, type Etapa4, type Pantalla } from "@/lib/proyectos/etapa4";
import type { Modo } from "@/lib/proyectos/modo";
import {
  clasificarPantallas,
  EXPLICACION,
  type Origen,
} from "@/lib/proyectos/origen-pantallas";

/**
 * Las pantallas, dibujadas como pantallas.
 *
 * Antes cada elemento se pintaba igual: una caja punteada con su nombre
 * dentro. Daba lo mismo si era una lista, un botón o un campo, así que la
 * maqueta prometía una pantalla y entregaba una lista con bordes.
 *
 * Ahora cada tipo se dibuja como lo que es. No es decoración: el tipo de
 * elemento es información que la etapa 4 produce y que antes había que leer
 * palabra por palabra en vez de reconocerla de un vistazo.
 */

/** Una lista: tres filas apiladas, la última a medias, como se ve una lista. */
function Lista({ elemento }: { elemento: Elemento }) {
  return (
    <div className="flex flex-col gap-1">
      <Etiqueta elemento={elemento} />
      <div className="flex flex-col gap-1">
        {[1, 0.85, 0.6].map((ancho, i) => (
          <div
            key={i}
            style={{ width: `${ancho * 100}%` }}
            className="h-3 rounded-sm bg-[color-mix(in_oklab,var(--artico)_18%,transparent)]"
          />
        ))}
      </div>
    </div>
  );
}

/** Un campo de formulario: su etiqueta y la caja donde se escribe. */
function Campo({ elemento }: { elemento: Elemento }) {
  return (
    <div className="flex flex-col gap-1">
      <Etiqueta elemento={elemento} />
      <div className="h-6 rounded border border-[var(--vidrio-borde)] bg-[color-mix(in_oklab,var(--medianoche)_45%,transparent)]" />
    </div>
  );
}

/** Una acción: un botón, con la forma y el peso de un botón. */
function Accion({ elemento }: { elemento: Elemento }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="inline-flex w-fit rounded-[var(--radio-pastilla)] bg-[color-mix(in_oklab,var(--logro)_30%,transparent)] px-3 py-1 text-xs font-medium">
        {elemento.nombre}
      </span>
      {elemento.descripcion && (
        <span className="text-[11px] text-[var(--texto-tenue)]">{elemento.descripcion}</span>
      )}
    </div>
  );
}

/** Un dato: una etiqueta y su valor, como se muestra un dato en pantalla. */
function Dato({ elemento }: { elemento: Elemento }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-xs text-[var(--texto-tenue)]">{elemento.nombre}</span>
      <span className="h-3 flex-1 rounded-sm bg-[color-mix(in_oklab,var(--blanco)_10%,transparent)]" />
    </div>
  );
}

function Etiqueta({ elemento }: { elemento: Elemento }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-xs font-medium">{elemento.nombre}</span>
      {elemento.descripcion && (
        <span className="truncate text-[11px] text-[var(--texto-tenue)]">
          {elemento.descripcion}
        </span>
      )}
    </div>
  );
}

function ElementoDibujado({ elemento }: { elemento: Elemento }) {
  switch (elemento.tipo) {
    case "lista":
      return <Lista elemento={elemento} />;
    case "formulario":
      return <Campo elemento={elemento} />;
    case "accion":
      return <Accion elemento={elemento} />;
    default:
      return <Dato elemento={elemento} />;
  }
}

/** De dónde salió esta pantalla, en dos letras y con su explicación al pasar. */
function Procedencia({ origen }: { origen: Origen }) {
  return (
    <span
      title={EXPLICACION[origen]}
      className="insignia shrink-0"
      style={
        origen === "propuesta"
          ? { borderColor: "color-mix(in oklab, var(--artico) 45%, transparent)" }
          : undefined
      }
    >
      {origen === "derivada" ? "de la API" : "de la IA"}
    </span>
  );
}

function Maqueta({
  pantalla,
  modo,
  origen,
}: {
  pantalla: Pantalla;
  modo: Modo;
  origen: Origen;
}) {
  return (
    <article className="vidrio-interior flex flex-col overflow-hidden">
      <header className="flex items-center gap-1.5 border-b border-[var(--vidrio-borde)] bg-[color-mix(in_oklab,var(--medianoche)_45%,transparent)] px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-[var(--artico)]" aria-hidden="true" />
        <span className="h-2 w-2 rounded-full bg-[var(--artico)]" aria-hidden="true" />
        <span className="h-2 w-2 rounded-full bg-[var(--artico)]" aria-hidden="true" />
        <h4 className="ml-2 text-sm font-medium">{pantalla.nombre}</h4>
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {pantalla.esInicio && <span className="insignia">entrada</span>}
          <Procedencia origen={origen} />
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-3 p-3">
        {pantalla.proposito && (
          <p className="text-xs text-[var(--texto-suave)]">{pantalla.proposito}</p>
        )}

        <div className="flex flex-col gap-3">
          {pantalla.elementos.map((elemento) => (
            <ElementoDibujado key={elemento.nombre} elemento={elemento} />
          ))}
        </div>

        {pantalla.estados.length > 0 && (
          <details className="group mt-auto">
            <summary className="cursor-pointer list-none pt-2 text-[11px] text-[var(--texto-tenue)] transition hover:text-[var(--texto)]">
              <span aria-hidden className="inline-block transition-transform group-open:rotate-90">
                ▸
              </span>{" "}
              Qué muestra si algo falla ({pantalla.estados.length})
            </summary>
            <dl className="mt-1.5 flex flex-col gap-1 text-[11px]">
              {pantalla.estados.map((estado) => (
                <div key={estado.situacion}>
                  <dt className="inline font-medium text-[var(--texto-tenue)]">
                    {SITUACIONES.find((una) => una.clave === estado.situacion)?.titulo ??
                      estado.situacion}
                    :{" "}
                  </dt>
                  <dd className="inline text-[var(--texto-suave)]">{estado.queMuestra}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}

        {modo === "tecnico" && pantalla.endpoints.length > 0 && (
          <p className="tecnico pt-2 text-[11px]">
            {pantalla.endpoints.join(" · ")}
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * Los caminos que se pueden recorrer, siguiendo las flechas.
 *
 * El mapa era una lista de pares sueltos: cada origen con sus destinos. Eso
 * es la estructura del dato, no el recorrido, y obliga a armar el camino en
 * la cabeza. Aquí se siguen las flechas desde la entrada y se muestran las
 * cadenas completas, que es lo que la etapa intenta describir.
 */
function caminos(etapa4: Etapa4): string[][] {
  if (etapa4.navegacion.length === 0) return [];

  const salidas = new Map<string, { hacia: string; accion: string }[]>();
  for (const paso of etapa4.navegacion) {
    salidas.set(paso.desde, [...(salidas.get(paso.desde) ?? []), paso]);
  }

  const destinos = new Set(etapa4.navegacion.map((paso) => paso.hacia));
  // Se empieza por donde nadie llega: esas son las entradas de verdad. Si
  // todo tiene entrada, el grafo es un ciclo y se parte por la pantalla de
  // inicio o, si no hay, por el primer origen.
  const inicios = [...salidas.keys()].filter((nombre) => !destinos.has(nombre));
  if (inicios.length === 0) {
    const inicio = etapa4.pantallas.find((p) => p.esInicio)?.nombre;
    inicios.push(inicio && salidas.has(inicio) ? inicio : [...salidas.keys()][0]);
  }

  const encontrados: string[][] = [];

  function seguir(desde: string, camino: string[]) {
    // Un ciclo corta aquí: ya se dijo que desde esa pantalla se puede volver.
    if (camino.includes(desde)) {
      encontrados.push([...camino, desde]);
      return;
    }

    const siguientes = salidas.get(desde) ?? [];
    if (siguientes.length === 0) {
      encontrados.push([...camino, desde]);
      return;
    }

    for (const paso of siguientes) {
      seguir(paso.hacia, [...camino, desde]);
    }
  }

  for (const inicio of inicios) seguir(inicio, []);

  return encontrados;
}

function Recorridos({ etapa4 }: { etapa4: Etapa4 }) {
  const rutas = caminos(etapa4);
  if (rutas.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-sm font-medium">Por dónde se pasa</h4>
      <ul className="flex flex-col gap-2">
        {rutas.map((ruta, i) => (
          <li
            key={i}
            className="vidrio-interior flex flex-wrap items-center gap-x-2 gap-y-1 p-3 text-sm"
          >
            {ruta.map((pantalla, paso) => (
              <span key={`${pantalla}-${paso}`} className="flex items-center gap-2">
                {paso > 0 && (
                  <span aria-hidden className="text-[var(--artico)]">
                    →
                  </span>
                )}
                <span>{pantalla}</span>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Agrupa por quién ve cada pantalla.
 *
 * Es la misma decisión que en la API: «lo que ve un estudiante» describe el
 * producto, mientras que una lista de pantallas describe el inventario. Una
 * pantalla que ven dos roles aparece en los dos grupos, porque la pregunta
 * que esto responde es qué ve cada uno.
 */
function porRol(pantallas: Pantalla[]): Map<string, Pantalla[]> {
  const grupos = new Map<string, Pantalla[]>();

  for (const pantalla of pantallas) {
    const roles = pantalla.rolesQueLaVen.length > 0 ? pantalla.rolesQueLaVen : ["Sin rol asignado"];
    for (const rol of roles) {
      grupos.set(rol, [...(grupos.get(rol) ?? []), pantalla]);
    }
  }

  return grupos;
}

export function Pantallas({
  etapa4,
  etapa3,
  modo,
}: {
  etapa4: Etapa4;
  etapa3: Etapa3;
  modo: Modo;
}) {
  if (etapa4.pantallas.length === 0) return null;

  // Por nombre y no por posición: una pantalla puede salir en dos grupos
  // porque la ven dos roles, y su procedencia es la misma en los dos.
  const origenes = new Map(
    clasificarPantallas(etapa4, etapa3).map((una) => [una.pantalla.nombre, una.origen]),
  );

  const grupos = porRol(etapa4.pantallas);
  const repetidas =
    [...grupos.values()].reduce((suma, lista) => suma + lista.length, 0) >
    etapa4.pantallas.length;

  return (
    <div className="flex flex-col gap-6">
      {[...grupos.entries()].map(([rol, pantallas]) => (
        <section key={rol} className="flex flex-col gap-2">
          <h4 className="flex items-baseline gap-2 text-sm font-medium">
            Lo que ve: {rol}
            <span className="text-xs font-normal text-[var(--texto-tenue)]">
              {pantallas.length} {pantallas.length === 1 ? "pantalla" : "pantallas"}
            </span>
          </h4>

          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {pantallas.map((pantalla) => (
              <Maqueta
                key={`${rol}-${pantalla.nombre}`}
                pantalla={pantalla}
                modo={modo}
                origen={origenes.get(pantalla.nombre) ?? "propuesta"}
              />
            ))}
          </div>
        </section>
      ))}

      {repetidas && (
        <p className="text-xs text-[var(--texto-tenue)]">
          Son {etapa4.pantallas.length} pantallas distintas. Las que ven dos roles
          aparecen en los dos grupos.
        </p>
      )}

      <Recorridos etapa4={etapa4} />
    </div>
  );
}
