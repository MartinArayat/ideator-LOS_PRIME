import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listarProyectos } from "@/lib/proyectos/consultas";
import { cerrarSesion } from "../login/actions";
import { NuevoProyecto } from "./nuevo-proyecto";

export default async function ProyectosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const proyectos = await listarProyectos();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-12">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Proyectos</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{user.email}</p>
        </div>
        <form action={cerrarSesion}>
          <button className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">
            Cerrar sesión
          </button>
        </form>
      </header>

      <NuevoProyecto />

      <section className="flex flex-col gap-2">
        {proyectos.length === 0 ? (
          <p className="rounded-md border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
            Todavía no participas en ningún proyecto.
          </p>
        ) : (
          proyectos.map((proyecto) => (
            <Link
              key={proyecto.id}
              href={`/proyectos/${proyecto.id}`}
              className="rounded-lg border border-zinc-200 px-4 py-3 transition hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{proyecto.nombre}</span>
                <span className="text-xs text-zinc-500">Etapa {proyecto.etapa_actual}</span>
              </div>
              {proyecto.descripcion && (
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {proyecto.descripcion}
                </p>
              )}
            </Link>
          ))
        )}
      </section>
    </main>
  );
}
