import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cerrarSesion } from "../login/actions";

export default async function ProyectosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // El proxy ya protege esta ruta; esta comprobación es la segunda barrera
  // por si la página se renderiza fuera de ese flujo.
  if (!user) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Proyectos</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Sesión iniciada como {user.email}
          </p>
        </div>
        <form action={cerrarSesion}>
          <button className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">
            Cerrar sesión
          </button>
        </form>
      </div>

      <p className="rounded-md border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
        Todavía no hay proyectos. La creación de proyectos llega en la Épica 3.
      </p>
    </main>
  );
}
