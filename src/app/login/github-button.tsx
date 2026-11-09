"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function BotonGitHub({ redirectTo }: { redirectTo?: string }) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function entrarConGitHub() {
    setCargando(true);
    setError(null);

    const supabase = createClient();
    const destino = new URL("/auth/callback", window.location.origin);
    if (redirectTo) destino.searchParams.set("redirectTo", redirectTo);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: destino.toString() },
    });

    if (error) {
      setError("No se pudo conectar con GitHub. Inténtalo de nuevo.");
      setCargando(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={entrarConGitHub}
        disabled={cargando}
        className="boton boton-secundario w-full"
      >
        {cargando ? "Conectando…" : "Continuar con GitHub"}
      </button>
      {error && <p className="text-sm text-[var(--peligro)]">{error}</p>}
    </div>
  );
}
