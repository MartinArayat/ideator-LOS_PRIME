"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ResumenEtapa } from "./etapas-resumen";

/**
 * Menú del proyecto.
 *
 * Es navegación de verdad, no anclas que bajan por una página larga: cada
 * etapa tiene su propia dirección. Por eso marca dónde estás, el botón de
 * atrás funciona y se puede compartir el enlace de una etapa concreta.
 */

function Entrada({
  href,
  activo,
  children,
}: {
  href: string;
  activo: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      className={`flex items-center gap-2 rounded-[var(--radio-pastilla)] border px-3 py-2 text-sm transition lg:rounded-[var(--radio-chico)] ${
        activo
          ? "border-[color-mix(in_oklab,var(--alabastro)_45%,transparent)] bg-[color-mix(in_oklab,var(--pizarra)_38%,transparent)] text-[var(--texto)]"
          : "border-[var(--vidrio-borde)] text-[var(--texto-suave)] hover:border-[color-mix(in_oklab,var(--alabastro)_40%,transparent)] hover:text-[var(--texto)] lg:border-transparent lg:hover:bg-[color-mix(in_oklab,var(--pizarra)_24%,transparent)]"
      }`}
    >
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

  return (
    <nav aria-label="Secciones del proyecto" className="lg:sticky lg:top-24 lg:self-start">
      <ul className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
        <li className="shrink-0 lg:shrink">
          <Entrada href={base} activo={ruta === base}>
            Resumen
          </Entrada>
        </li>

        {etapas.map((etapa) => (
          <li key={etapa.numero} className="shrink-0 lg:shrink">
            <Entrada
              href={`${base}/etapa/${etapa.numero}`}
              activo={ruta === `${base}/etapa/${etapa.numero}`}
            >
              <span className="numero-etapa">{String(etapa.numero).padStart(2, "0")}</span>
              <span className="truncate">{etapa.titulo}</span>
              {etapa.lista && (
                <span aria-hidden className="ml-auto text-[var(--logro)]">
                  ✓
                </span>
              )}
            </Entrada>
          </li>
        ))}

        <li className="shrink-0 lg:mt-2 lg:shrink lg:border-t lg:border-[var(--vidrio-borde)] lg:pt-2">
          <Entrada href={`${base}/revision`} activo={ruta === `${base}/revision`}>
            Revisión final
          </Entrada>
        </li>
        <li className="shrink-0 lg:shrink">
          <Entrada href={`${base}/ajustes`} activo={ruta === `${base}/ajustes`}>
            Ajustes
          </Entrada>
        </li>
      </ul>
    </nav>
  );
}
