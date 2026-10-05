import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Ideator</h1>
        <p className="max-w-md text-zinc-600 dark:text-zinc-400">
          Transforma una idea inicial en una especificación técnica completa,
          lista para que otra IA la implemente.
        </p>
      </div>

      {user ? (
        <div className="flex flex-col items-center gap-2">
          <Link
            href="/proyectos"
            className="rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Ir a mis proyectos
          </Link>
          <span className="text-xs text-zinc-500">Sesión iniciada como {user.email}</span>
        </div>
      ) : (
        <Link
          href="/login"
          className="rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Iniciar sesión
        </Link>
      )}
    </main>
  );
}
