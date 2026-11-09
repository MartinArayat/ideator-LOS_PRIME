/**
 * Bloque que se abre cuando hace falta.
 *
 * La pantalla del proyecto muestra cinco etapas completas y, con todo
 * desplegado, recorrerla con la rueda tomaba demasiado. Lo pesado (el
 * diagrama, los endpoints, las pantallas, las recetas) queda cerrado con un
 * resumen de qué hay dentro, y se abre solo lo que se está mirando.
 */
export function Desplegable({
  titulo,
  cuantos,
  abiertoPorDefecto = false,
  children,
}: {
  titulo: string;
  cuantos?: string;
  abiertoPorDefecto?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={abiertoPorDefecto} className="group vidrio-interior">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm transition hover:text-[var(--texto)]">
        <span
          aria-hidden
          className="text-[var(--texto-tenue)] transition-transform group-open:rotate-90"
        >
          ▸
        </span>
        <span className="font-medium">{titulo}</span>
        {cuantos && <span className="ml-auto text-xs text-[var(--texto-tenue)]">{cuantos}</span>}
      </summary>
      <div className="border-t border-[var(--vidrio-borde)] p-4">{children}</div>
    </details>
  );
}
