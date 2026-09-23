import { FormularioLogin } from "./form";
import { BotonGitHub } from "./github-button";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const redirectTo =
    typeof params.redirectTo === "string" ? params.redirectTo : undefined;
  const huboErrorSso = params.error === "sso";

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Ideator</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Inicia sesión para trabajar en tus proyectos.
          </p>
        </div>

        {huboErrorSso && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            No se pudo completar el inicio de sesión con GitHub.
          </p>
        )}

        <FormularioLogin />

        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />o
          <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
        </div>

        <BotonGitHub redirectTo={redirectTo} />
      </div>
    </main>
  );
}
