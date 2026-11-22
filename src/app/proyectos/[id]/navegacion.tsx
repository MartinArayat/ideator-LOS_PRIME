"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ResumenEtapa } from "./etapas-resumen";

/**
 * Barra de proceso del proyecto.
 *
 * Es navegación de verdad, no anclas que bajan por una página larga: cada
 * etapa tiene su propia dirección. Por eso marca dónde estás, el botón de
 * atrás funciona y se puede compartir el enlace de una etapa concreta.
 *
 * Las cinco etapas van dentro de un riel porque son una secuencia y se leen
 * de izquierda a derecha. Resumen, revisión y ajustes quedan fuera, como
 * botones blancos: no son pasos del proceso y conviene que se distingan por
 * ser otra cosa, no por ser más tenues.
 */

type Marca = { x: number; ancho: number };

/**
 * En el servidor no hay nada que medir y useLayoutEffect avisa de eso en
 * consola. En el navegador sí tiene que ser antes de pintar, para que la
 * marca no aparezca primero en el lugar equivocado.
 */
const useEfectoDeMedida =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function Enlace({
  href,
  activo,
  clase,
  children,
}: {
  href: string;
  activo: boolean;
  clase: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} aria-current={activo ? "page" : undefined} className={clase}>
      {children}
    </Link>
  );
}

export function Navegacion({
  proyectoId,
  etapas,
}: {
  proyectoId: string;
  etapas: ResumenEtapa[];
}) {
  const ruta = usePathname();
  const base = `/proyectos/${proyectoId}`;

  const riel = useRef<HTMLDivElement>(null);
  const pasos = useRef<(HTMLLIElement | null)[]>([]);
  const [marca, setMarca] = useState<Marca | null>(null);

  const activa = etapas.findIndex(
    (etapa) => ruta === `${base}/etapa/${etapa.numero}`,
  );

  /**
   * La marca se dibuja encima del paso activo, así que hay que medirlo. No
   * se puede resolver solo con CSS: los pasos no miden lo mismo porque los
   * títulos tienen largos distintos.
   *
   * Se mide con rectángulos y no con offsetLeft para no depender de cuál
   * resulte ser el elemento de referencia en el árbol.
   */
  const medir = useCallback(() => {
    const contenedor = riel.current;
    const paso = activa >= 0 ? pasos.current[activa] : null;

    if (!contenedor || !paso) {
      setMarca(null);
      return;
    }

    const caja = paso.getBoundingClientRect();
    const fondo = contenedor.getBoundingClientRect();
    setMarca({ x: caja.left - fondo.left, ancho: caja.width });
  }, [activa]);

  useEfectoDeMedida(medir, [medir]);

  // Si cambia el ancho del riel (ventana, zoom) o termina de cargar la
  // tipografía, hay que volver a medir: con la fuente de reserva los pasos
  // no miden lo mismo y la marca queda corrida.
  useEffect(() => {
    const nodo = riel.current;
    if (!nodo) return;

    void document.fonts?.ready.then(medir);

    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => observador.disconnect();
  }, [medir]);

  return (
    <nav
      aria-label="Secciones del proyecto"
      className="sin-barra flex items-center justify-between gap-4 overflow-x-auto pb-1"
    >
      <div className="flex shrink-0 items-center gap-2">
        <Link href="/proyectos" title="Volver a proyectos" className="barra-volver">
          <span className="sr-only">Volver a proyectos</span>
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M15 5 8 12l7 7" />
          </svg>
        </Link>

        <Enlace href={base} activo={ruta === base} clase="barra-boton">
          Resumen
        </Enlace>
      </div>

      <div ref={riel} className="proceso shrink-0">
        <span
          aria-hidden
          className="proceso-marca"
          style={{
            width: marca ? `${marca.ancho}px` : 0,
            transform: `translateX(${marca ? marca.x : 0}px)`,
            opacity: marca ? 1 : 0,
          }}
        />

        <ol className="proceso-pasos">
          {etapas.map((etapa, indice) => {
            const href = `${base}/etapa/${etapa.numero}`;
            return (
              <li
                key={etapa.numero}
                ref={(nodo) => {
                  pasos.current[indice] = nodo;
                }}
                className="flex"
              >
                <Enlace href={href} activo={ruta === href} clase="proceso-paso">
                  <span>{etapa.titulo}</span>
                  <span
                    aria-hidden
                    title={etapa.lista ? "Etapa lista" : "Etapa pendiente"}
                    className={`proceso-punto ${etapa.lista ? "proceso-punto-encendido" : ""}`}
                  />
                </Enlace>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Enlace
          href={`${base}/revision`}
          activo={ruta === `${base}/revision`}
          clase="barra-boton"
        >
          Revisión
        </Enlace>
        <Enlace
          href={`${base}/ajustes`}
          activo={ruta === `${base}/ajustes`}
          clase="barra-boton"
        >
          Ajustes
        </Enlace>
      </div>
    </nav>
  );
}
