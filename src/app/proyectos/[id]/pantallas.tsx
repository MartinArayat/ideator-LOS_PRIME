import type { Etapa4, Pantalla } from "@/lib/proyectos/etapa4";

const ESTILO_ELEMENTO: Record<string, string> = {
  dato: "border-[var(--vidrio-borde)]",
  lista: "border-sky-300 dark:border-sky-800",
  formulario: "border-violet-300 dark:border-violet-800",
  accion: "border-green-400 bg-green-50 dark:border-green-800 dark:bg-green-950/30",
};

/** Mockup de baja fidelidad: la pantalla como una ventana con sus elementos. */
function Mockup({ pantalla }: { pantalla: Pantalla }) {
  return (
    <article className="vidrio-interior overflow-hidden">
      <header className="flex items-center gap-1.5 border-b border-[var(--vidrio-borde)] bg-[color-mix(in_oklab,var(--medianoche)_45%,transparent)] px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-[var(--artico)]" aria-hidden="true" />
        <span className="h-2 w-2 rounded-full bg-[var(--artico)]" aria-hidden="true" />
        <span className="h-2 w-2 rounded-full bg-[var(--artico)]" aria-hidden="true" />
        <h4 className="ml-2 text-sm font-medium">{pantalla.nombre}</h4>
        {pantalla.esInicio && (
          <span className="ml-auto text-xs text-[var(--texto-tenue)]">entrada</span>
        )}
      </header>

      <div className="flex flex-col gap-2 p-3">
        {pantalla.proposito && (
          <p className="text-xs text-[var(--texto-suave)]">{pantalla.proposito}</p>
        )}

        <div className="flex flex-col gap-1.5">
          {pantalla.elementos.map((elemento) => (
            <div
              key={elemento.nombre}
              className={`rounded border border-dashed px-2 py-1.5 text-xs ${
                ESTILO_ELEMENTO[elemento.tipo] ?? ESTILO_ELEMENTO.dato
              }`}
            >
              <span className="font-medium">{elemento.nombre}</span>
              {elemento.descripcion && (
                <span className="text-[var(--texto-tenue)]"> · {elemento.descripcion}</span>
              )}
            </div>
          ))}
        </div>

        {pantalla.rolesQueLaVen.length > 0 && (
          <p className="text-xs text-[var(--texto-tenue)]">
            La ven: {pantalla.rolesQueLaVen.join(", ")}
          </p>
        )}

        {pantalla.endpoints.length > 0 && (
          <p className="tecnico text-[11px]">
            {pantalla.endpoints.join(" · ")}
          </p>
        )}
      </div>
    </article>
  );
}

/** Mapa de navegación agrupado por pantalla de origen. */
function Mapa({ etapa4 }: { etapa4: Etapa4 }) {
  if (etapa4.navegacion.length === 0) return null;

  const origenes = new Map<string, typeof etapa4.navegacion>();
  for (const paso of etapa4.navegacion) {
    origenes.set(paso.desde, [...(origenes.get(paso.desde) ?? []), paso]);
  }

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-medium">Mapa de navegación</h4>
      <ul className="flex flex-col gap-2 text-sm">
        {[...origenes.entries()].map(([desde, pasos]) => (
          <li key={desde} className="flex flex-col gap-0.5">
            <span className="font-medium">{desde}</span>
            <ul className="flex flex-col gap-0.5 pl-4">
              {pasos.map((paso) => (
                <li key={`${paso.desde}-${paso.hacia}`} className="text-[var(--texto-suave)]">
                  └─ <span className="text-xs">{paso.accion || "ir a"}</span> →{" "}
                  <span className="text-[var(--texto)]">{paso.hacia}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Pantallas({ etapa4 }: { etapa4: Etapa4 }) {
  if (etapa4.pantallas.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {etapa4.pantallas.map((pantalla) => (
          <Mockup key={pantalla.nombre} pantalla={pantalla} />
        ))}
      </div>
      <Mapa etapa4={etapa4} />
    </div>
  );
}
