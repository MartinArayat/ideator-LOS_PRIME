"use client";

import { useActionState } from "react";
import {
  iniciarSesion,
  registrarse,
  type EstadoAuth,
} from "./actions";

const ESTADO_INICIAL: EstadoAuth = { error: null };

export function FormularioLogin() {
  const [estadoEntrar, accionEntrar, entrando] = useActionState(
    iniciarSesion,
    ESTADO_INICIAL,
  );
  const [estadoRegistro, accionRegistro, registrando] = useActionState(
    registrarse,
    ESTADO_INICIAL,
  );

  const estado = estadoRegistro.mensaje ? estadoRegistro : estadoEntrar;
  const ocupado = entrando || registrando;

  return (
    <form className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Correo
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          className="rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Contraseña
        <input
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete="current-password"
          className="rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </label>

      {estado.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado.mensaje && (
        <p className="text-sm text-green-600">{estado.mensaje}</p>
      )}

      <div className="flex gap-2">
        <button
          formAction={accionEntrar}
          disabled={ocupado}
          className="flex-1 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {entrando ? "Entrando…" : "Iniciar sesión"}
        </button>
        <button
          formAction={accionRegistro}
          disabled={ocupado}
          className="flex-1 rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          {registrando ? "Creando…" : "Crear cuenta"}
        </button>
      </div>
    </form>
  );
}
