/**
 * Aviso permanente de que detrás hay un modelo de lenguaje.
 *
 * Va en el pie de todas las páginas y no se puede cerrar. Quien lea los
 * documentos que genera Ideator tiene que saber de dónde salen: lo que la
 * aplicación propone es una propuesta, no una verdad, y la responsabilidad de
 * revisarla es del equipo.
 */
export function AvisoIA() {
  return (
    <footer className="mt-auto border-t border-zinc-200 px-6 py-4 dark:border-zinc-800">
      <p className="mx-auto max-w-3xl text-xs text-zinc-500">
        Ideator trabaja con inteligencia artificial: las preguntas, el modelo de datos, la
        API, las pantallas y la arquitectura los propone un modelo de lenguaje y{" "}
        <strong className="font-medium">pueden contener errores</strong>. Todo lo que
        genera es una propuesta para revisar y corregir, no un resultado final. Revisa cada
        etapa antes de aprobarla.
      </p>
    </footer>
  );
}
