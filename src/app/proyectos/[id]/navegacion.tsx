"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ResumenEtapa } from "./etapas-resumen";

/**
 * El recorrido del proyecto, en un solo riel.
 *
 * Antes había tres cosas distintas en la misma fila: un círculo sin nombre
 * para volver, un riel con las seis etapas y dos botones blancos sueltos.
 * Tres lenguajes visuales para una sola pregunta —«¿dónde estoy y a dónde
 * puedo ir?»— y lo más llamativo de la pantalla, el blanco, gastado en lo
 * menos importante.
 *
 * Ahora es un recorrido: se entra por el resumen, se pasa por las seis
 * etapas y se termina en la revisión, que es donde salen los documentos. Ese
 * es el orden real del trabajo, así que se dibuja en ese orden. Los ajustes
 * no son parte del recorrido y salen del riel.
 *
 * Es navegación de verdad, no anclas que bajan por una página larga: cada
 * etapa tiene su propia dirección, el botón de atrás funciona y se puede
 * compartir el enlace de una etapa concreta.
 */

type Parada = {
  href: string;
  texto: string;
  /** Su número dentro de las seis etapas. El resumen y la revisión no tienen. */
  numero?: number;
  /** Si lleva luz, y si está encendida. El resumen no lleva. */
  listo?: boolean;
  /** Una línea antes, para separar el resumen y la revisión de las etapas. */
  separar?: boolean;
};

type Marca = { x: number; ancho: number };

/**
 * En el servidor no hay nada que medir y useLayoutEffect avisa de eso en
 * consola. En el navegador sí tiene que ser antes de pintar, para que la
 * marca no aparezca primero en el lugar equivocado.
 */
const useEfectoDeMedida =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function paradas(base: string, etapas: ResumenEtapa[]): Parada[] {
  return [
    { href: base, texto: "Resumen" },
    ...etapas.map((etapa, indice) => ({
      href: `${base}/etapa/${etapa.numero}`,
      texto: etapa.corto,
      numero: etapa.numero,
      listo: etapa.lista,
      separar: indice === 0,
    })),
    {
      href: `${base}/revision`,
      texto: "Revisión",
      listo: etapas.every((etapa) => etapa.lista),
      separar: true,
    },
  ];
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
  const lista = paradas(base, etapas);

  const riel = useRef<HTMLDivElement>(null);
  const enlaces = useRef<(HTMLAnchorElement | null)[]>([]);
  const [marca, setMarca] = useState<Marca | null>(null);
  const volverAMedir = useRef<() => void>(() => {});

  const activa = lista.findIndex((parada) => ruta === parada.href);

  /**
   * La marca se dibuja encima de la parada activa, así que hay que medirla.
   * No se puede resolver solo con CSS: las paradas no miden lo mismo porque
   * los títulos tienen largos distintos.
   *
   * Se mide el enlace y no la celda que lo contiene, porque esa celda puede
   * llevar además la línea separadora y la marca quedaría corrida.
   */
  useEfectoDeMedida(() => {
    function medir() {
      const contenedor = riel.current;
      const enlace = activa >= 0 ? enlaces.current[activa] : null;

      if (!contenedor || !enlace) {
        setMarca(null);
        return;
      }

      const caja = enlace.getBoundingClientRect();
      const fondo = contenedor.getBoundingClientRect();
      setMarca({ x: caja.left - fondo.left, ancho: caja.width });
    }

    // La deja a mano para quien observe el riel: así ese observador se
    // instala una sola vez y no se rearma en cada dibujo.
    volverAMedir.current = medir;
    medir();
  }, [activa]);

  // Si cambia el ancho del riel (ventana, zoom) o termina de cargar la
  // tipografía, hay que volver a medir: con la fuente de reserva las paradas
  // no miden lo mismo y la marca queda corrida.
  useEffect(() => {
    const nodo = riel.current;
    if (!nodo) return;

    const medir = () => volverAMedir.current();
    void document.fonts?.ready.then(medir);

    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(medir);
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  return (
    <nav aria-label="Recorrido del proyecto" className="sin-barra overflow-x-auto pb-1">
      <div ref={riel} className="proceso">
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
          {lista.map((parada, indice) => (
            <li key={parada.href} className="flex">
              {parada.separar && <span aria-hidden className="proceso-sep" />}

              <Link
                href={parada.href}
                ref={(nodo) => {
                  enlaces.current[indice] = nodo;
                }}
                aria-current={ruta === parada.href ? "page" : undefined}
                className="proceso-paso"
              >
                {parada.numero !== undefined && (
                  <span aria-hidden className="proceso-num">
                    {parada.numero}
                  </span>
                )}
                <span>{parada.texto}</span>
                {parada.listo !== undefined && (
                  <span
                    aria-hidden
                    title={parada.listo ? "Lista" : "Pendiente"}
                    className={`proceso-punto ${parada.listo ? "proceso-punto-encendido" : ""}`}
                  />
                )}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
