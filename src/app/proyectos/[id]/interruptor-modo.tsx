"use client";

import { usePathname } from "next/navigation";
import { cambiarModo } from "@/lib/proyectos/modo-accion";
import type { Modo } from "@/lib/proyectos/modo";

/**
 * Cambia el vocabulario de las etapas técnicas.
 *
 * Dos botones y no una casilla: una casilla obliga a leer su etiqueta y
 * deducir qué pasa al marcarla. Aquí se ve de una las dos opciones y cuál
 * está puesta.
 *
 * Manda la ruta actual para que el servidor revalide esta pantalla y no otra:
 * el interruptor vive en una barra compartida por seis pantallas distintas.
 */
export function InterruptorModo({ modo }: { modo: Modo }) {
  const ruta = usePathname();

  return (
    <form action={cambiarModo} className="proceso shrink-0" aria-label="Cómo se muestra">
      <input type="hidden" name="ruta" value={ruta} />

      {(
        [
          ["simple", "En simple"],
          ["tecnico", "Técnico"],
        ] as const
      ).map(([valor, texto]) => (
        <button
          key={valor}
          name="modo"
          value={valor}
          aria-pressed={modo === valor}
          title={
            valor === "simple"
              ? "Describe el producto sin jerga"
              : "Muestra tipos, rutas y códigos tal como se van a implementar"
          }
          className="proceso-paso"
          style={
            modo === valor
              ? {
                  background: "color-mix(in oklab, var(--artico) 30%, transparent)",
                  border: "1px solid color-mix(in oklab, var(--blanco) 26%, transparent)",
                  color: "var(--texto)",
                }
              : undefined
          }
        >
          {texto}
        </button>
      ))}
    </form>
  );
}
