/**
 * Las dos cajas que aparecen en todas las etapas.
 *
 * Problemas y avisos se dibujaban igual cinco veces, con pequeñas
 * diferencias entre una etapa y otra. La distinción importa y conviene que
 * se vea siempre igual: lo que bloquea tiene borde de alerta, lo que solo
 * conviene mirar no.
 */

export function Problemas({ titulo, items }: { titulo: string; items: string[] }) {
  if (items.length === 0) return null;

  return (
    <div className="caja-alerta">
      <h3 className="text-sm font-medium">
        {titulo} ({items.length})
      </h3>
      <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function ParaRevisar({ items, nota }: { items: string[]; nota?: string }) {
  if (items.length === 0) return null;

  return (
    <div className="caja-aviso">
      <h3 className="text-sm font-medium text-[var(--texto)]">
        Para revisar ({items.length})
      </h3>
      {nota && <p className="mt-0.5 text-xs text-[var(--texto-tenue)]">{nota}</p>}
      <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Encabezado común: título de la etapa y si está aprobada. */
export function TituloEtapa({
  numero,
  titulo,
  aprobada,
  etiqueta = "Aprobada",
}: {
  numero: number;
  titulo: string;
  aprobada: boolean;
  etiqueta?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <div className="flex flex-col gap-1">
        <span className="numero-etapa">Etapa {String(numero).padStart(2, "0")}</span>
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
      </div>
      {aprobada && <span className="insignia insignia-logro shrink-0">{etiqueta}</span>}
    </div>
  );
}

/**
 * Encabezado de las pantallas que no son etapas.
 *
 * Resumen, revisión y ajustes se titulaban cada una a su manera: una con
 * texto de 3xl, otra de 2xl, la tercera sin descripción. Son hermanas de las
 * etapas y conviene que se note.
 */
export function TituloPantalla({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  /** Lo que va al otro extremo del título: una insignia, un botón. */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex shrink-0 items-baseline justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        {descripcion && (
          <p className="max-w-2xl text-sm text-[var(--texto-suave)]">{descripcion}</p>
        )}
      </div>
      {children}
    </div>
  );
}

/** Lo que se muestra cuando una etapa todavía no se puede empezar. */
export function Bloqueada({ children }: { children: React.ReactNode }) {
  return <p className="caja-aviso text-sm">{children}</p>;
}
