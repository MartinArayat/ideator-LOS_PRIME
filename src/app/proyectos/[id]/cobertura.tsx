import {
  coberturaDePruebas,
  META,
  type Medida,
} from "@/lib/proyectos/cobertura-pruebas";
import type { Etapa2 } from "@/lib/proyectos/etapa2";
import type { Etapa3 } from "@/lib/proyectos/etapa3";
import type { Etapa4 } from "@/lib/proyectos/etapa4";
import type { Etapa6 } from "@/lib/proyectos/etapa6";

/**
 * Cuánto cubre el plan de pruebas, en números.
 *
 * Esto ya se sabía, pero se decía como advertencia: «15 de 18 endpoints no
 * tienen ningún caso». Nadie lee eso como una cobertura del 17%, y la
 * pregunta que hace quien recibe el plan es exactamente esa.
 *
 * Cada barra lleva al lado lo que falta, por su nombre. Un porcentaje solo
 * dice que hay deuda; la lista dice dónde está.
 */

function color(porcentaje: number, exacta: boolean): string {
  if (!exacta) return "var(--texto-tenue)";
  if (porcentaje >= META) return "var(--logro)";
  if (porcentaje >= 50) return "var(--alerta)";
  return "var(--peligro)";
}

function Barra({ medida }: { medida: Medida }) {
  const tono = color(medida.porcentaje, medida.exacta);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm">{medida.titulo}</span>
        <span className="shrink-0 text-sm tabular-nums" style={{ color: tono }}>
          {medida.porcentaje}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={medida.titulo}
        aria-valuenow={medida.porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--medianoche)_60%,transparent)]"
      >
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${medida.porcentaje}%`, background: tono }}
        />
      </div>

      <p className="text-xs text-[var(--texto-tenue)]">
        {medida.cubiertos} de {medida.total} · {medida.explicacion}
      </p>

      {medida.faltantes.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer list-none text-xs text-[var(--texto-tenue)] transition hover:text-[var(--texto)]">
            <span aria-hidden className="inline-block transition-transform group-open:rotate-90">
              ▸
            </span>{" "}
            Ver los {medida.faltantes.length} que faltan
          </summary>
          <ul className="mt-1 flex flex-col gap-0.5 pl-4 text-xs text-[var(--texto-suave)]">
            {medida.faltantes.map((falta) => (
              <li key={falta}>{falta}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function Cobertura({
  etapa6,
  etapa2,
  etapa3,
  etapa4,
}: {
  etapa6: Etapa6;
  etapa2: Etapa2;
  etapa3: Etapa3;
  etapa4?: Etapa4;
}) {
  const cobertura = coberturaDePruebas(etapa6, etapa2, etapa3, etapa4);
  if (!cobertura.hayPlan) return null;

  const total = cobertura.reparto.reduce((suma, uno) => suma + uno.cuantos, 0);

  return (
    <section className="vidrio flex flex-col gap-4 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium">Cobertura del plan</h3>
        <span
          className={`insignia shrink-0 ${
            cobertura.cumpleMeta ? "insignia-logro" : "insignia-alerta"
          }`}
        >
          {cobertura.global}% · meta {META}%
        </span>
      </div>

      <p className="text-xs text-[var(--texto-tenue)]">
        {/* Se explica el criterio y no solo el número: un promedio escondería
            que una de las medidas está en cero. */}
        La cobertura del plan es la de su medida más débil. Un plan que prueba
        todos los endpoints y no trae datos con los que correr no está a medio
        camino: no se puede levantar.
      </p>

      <div className="flex flex-col gap-3">
        {cobertura.medidas.map((medida) => (
          <Barra key={medida.titulo} medida={medida} />
        ))}
      </div>

      <div className="flex flex-col gap-1 border-t border-[var(--vidrio-borde)] pt-3">
        <span className="text-xs font-medium text-[var(--texto-tenue)]">
          {total} casos en total
        </span>
        <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[var(--texto-suave)]">
          {cobertura.reparto.map((uno) => (
            <li key={uno.tipo}>
              <span
                className="tabular-nums"
                style={{
                  color: uno.cuantos === 0 ? "var(--alerta)" : "var(--texto)",
                }}
              >
                {uno.cuantos}
              </span>{" "}
              {uno.titulo.toLowerCase()}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
