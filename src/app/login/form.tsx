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
      <label className="flex flex-col gap-1.5 text-sm text-[var(--texto-suave)]">
        Correo
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          className="campo w-full"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm text-[var(--texto-suave)]">
        Contraseña
        <input
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete="current-password"
          className="campo w-full"
        />
      </label>

      {estado.error && <p className="text-sm text-[var(--peligro)]">{estado.error}</p>}
      {estado.mensaje && (
        <p className="text-sm text-[var(--logro)]">{estado.mensaje}</p>
      )}

      <div className="flex gap-2">
        <button
          formAction={accionEntrar}
          disabled={ocupado}
          className="boton boton-principal flex-1"
        >
          {entrando ? "Entrando…" : "Iniciar sesión"}
        </button>
        <button
          formAction={accionRegistro}
          disabled={ocupado}
          className="boton boton-secundario flex-1"
        >
          {registrando ? "Creando…" : "Crear cuenta"}
        </button>
      </div>
    </form>
  );
}
