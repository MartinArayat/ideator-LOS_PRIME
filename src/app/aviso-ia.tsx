/**
 * Aviso permanente de que detrás hay un modelo de lenguaje.
 *
 * Va en el pie de todas las páginas y no se puede cerrar. Quien lea los
 * documentos que genera casAIdea tiene que saber de dónde salen: lo que la
 * aplicación propone es una propuesta, no una verdad, y la responsabilidad de
 * revisarla es del equipo.
 */
export function AvisoIA({ compacto = false }: { compacto?: boolean } = {}) {
  if (compacto) {
    // En las pantallas de trabajo va como pie fijo de una linea: tiene que
    // verse siempre, pero no puede comerse el alto que necesita el contenido.
    return (
      <footer className="shrink-0 border-t border-[var(--vidrio-borde)] px-6 py-2">
        <p className="mx-auto max-w-7xl text-xs text-[var(--texto-tenue)]">
          Lo que propone casAIdea lo escribe un modelo de lenguaje y{" "}
          <strong className="font-medium text-[var(--texto-suave)]">
            puede contener errores
          </strong>
          . Revisa cada etapa antes de aprobarla.
        </p>
      </footer>
    );
  }

  return (
    <footer className="mt-auto border-t border-[var(--vidrio-borde)] px-6 py-5">
      <p className="mx-auto max-w-4xl text-xs leading-relaxed text-[var(--texto-tenue)]">
        casAIdea trabaja con inteligencia artificial: las preguntas, el modelo de datos, la
        API, las pantallas y la arquitectura los propone un modelo de lenguaje y{" "}
        <strong className="font-medium text-[var(--texto-suave)]">pueden contener errores</strong>. Todo lo que
        genera es una propuesta para revisar y corregir, no un resultado final. Revisa cada
        etapa antes de aprobarla.
      </p>
    </footer>
  );
}
