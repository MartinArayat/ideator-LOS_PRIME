import { FormularioLogin } from "./form";
import { BotonGitHub } from "./github-button";
import { AvisoIA } from "../aviso-ia";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const redirectTo =
    typeof params.redirectTo === "string" ? params.redirectTo : undefined;
  const huboErrorSso = params.error === "sso";

  // El contenedor scrollea y el contenido se centra dentro: al revés, un
  // contenido más alto que la ventana queda cortado por arriba y no hay
  // forma de alcanzarlo.
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <main className="flex items-center justify-center px-6 py-16">
      <div className="vidrio-alto flex w-full max-w-sm flex-col gap-6 p-8">
        <div className="flex flex-col gap-2 text-center">
          <span className="text-xs tracking-[0.3em] text-[var(--texto-tenue)]">
            casAIdea
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            De una idea a una especificación
          </h1>
          <p className="text-sm text-[var(--texto-suave)]">
            Inicia sesión para trabajar en tus proyectos.
          </p>
        </div>

        {huboErrorSso && (
          <p className="caja-alerta text-sm">
            No se pudo completar el inicio de sesión con GitHub.
          </p>
        )}

        <FormularioLogin />

        <div className="flex items-center gap-3 text-xs text-[var(--texto-tenue)]">
          <span className="h-px flex-1 bg-[var(--vidrio-borde)]" />o
          <span className="h-px flex-1 bg-[var(--vidrio-borde)]" />
        </div>

        <BotonGitHub redirectTo={redirectTo} />
      </div>
      </main>
      <AvisoIA />
    </div>
  );
}
