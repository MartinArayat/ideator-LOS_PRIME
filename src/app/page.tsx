import Link from "next/link";
import { obtenerMiNombre } from "@/lib/proyectos/consultas";
import { createClient } from "@/lib/supabase/server";
import { AvisoIA } from "./aviso-ia";

const ETAPAS = [
  "Definición del producto",
  "Modelo de datos",
  "Backend y API",
  "Frontend",
  "Arquitectura",
  "Pruebas y datos",
];

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const nombre = user ? await obtenerMiNombre() : null;

  // El contenedor scrollea y el contenido se centra dentro: al revés, un
  // contenido más alto que la ventana queda cortado por arriba y no hay
  // forma de alcanzarlo.
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <main className="mx-auto flex w-full max-w-4xl flex-col justify-center gap-12 px-6 py-20">
      <div className="flex flex-col gap-5">
        <span className="text-xs tracking-[0.3em] text-[var(--texto-tenue)]">
          casAIdea
        </span>
        <h1 className="max-w-2xl text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
          De una idea suelta a una especificación que otra IA puede construir.
        </h1>
        <p className="max-w-lg text-[var(--texto-suave)]">
          Seis etapas guiadas, una entrevista que no inventa lo que no dijiste, y dos
          documentos al final: qué construir y con qué.
        </p>
      </div>

      {/* Las etapas como pastillas apiladas: es la forma del producto. */}
      <ol className="flex flex-col gap-2">
        {ETAPAS.map((etapa, i) => (
          <li
            key={etapa}
            className="vidrio flex items-center gap-4 px-6 py-4"
            style={{ marginLeft: `${i * 0.75}rem` }}
          >
            <span className="numero-etapa">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-sm">{etapa}</span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col items-start gap-3">
        {user ? (
          <>
            <Link href="/proyectos" className="boton boton-principal">
              Ir a mis proyectos
            </Link>
            {/* El nombre y no el correo: confirma en qué cuenta estás sin
                dejar una dirección a la vista en cada captura. */}
            <span className="text-xs text-[var(--texto-tenue)]">
              {nombre ? `Sesión iniciada como ${nombre}` : "Sesión iniciada"}
            </span>
          </>
        ) : (
          <Link href="/login" className="boton boton-principal">
            Iniciar sesión
          </Link>
        )}
      </div>
      </main>
      <AvisoIA />
    </div>
  );
}
