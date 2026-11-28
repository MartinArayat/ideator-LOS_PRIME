"use client";

import { useActionState, useState } from "react";
import { LARGO_MINIMO } from "@/lib/auth/credenciales";
import { iniciarSesion, registrarse, type EstadoAuth } from "./actions";

const ESTADO_INICIAL: EstadoAuth = { error: null };

type Modo = "entrar" | "crear";

/**
 * Entrar o crear una cuenta.
 *
 * Antes eran dos botones bajo el mismo formulario, y el formulario no sabía
 * cuál de las dos cosas estaba haciendo: pedía ocho caracteres para iniciar
 * sesión, le decía al gestor de contraseñas que era una contraseña existente
 * aunque fuera nueva, y la única señal de que la cuenta se había creado era
 * una línea verde de doce píxeles debajo de los campos.
 *
 * Aquí el formulario elige primero qué está haciendo. Cambia el botón, el
 * texto de ayuda, lo que se le dice al gestor de contraseñas, y qué pasa
 * cuando termina: crear una cuenta no deja el formulario igual, lo reemplaza
 * por la instrucción de ir al correo.
 */
export function FormularioLogin() {
  const [modo, setModo] = useState<Modo>("entrar");
  const [verClave, setVerClave] = useState(false);

  const [estadoEntrar, accionEntrar, entrando] = useActionState(
    iniciarSesion,
    ESTADO_INICIAL,
  );
  const [estadoRegistro, accionRegistro, registrando] = useActionState(
    registrarse,
    ESTADO_INICIAL,
  );

  const creando = modo === "crear";
  const estado = creando ? estadoRegistro : estadoEntrar;
  const ocupado = entrando || registrando;

  // La cuenta quedó creada: el formulario ya no sirve de nada y lo que hace
  // falta es que la persona vaya a su correo.
  if (estadoRegistro.mensaje) {
    return <CuentaCreada mensaje={estadoRegistro.mensaje} onVolver={() => setModo("entrar")} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <Pestanas modo={modo} onCambiar={setModo} deshabilitado={ocupado} />

      <form
        action={creando ? accionRegistro : accionEntrar}
        className="flex flex-col gap-3"
      >
        <label className="flex flex-col gap-1.5 text-sm text-[var(--texto-suave)]">
          Correo
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="tu@correo.cl"
            className="campo w-full"
          />
        </label>

        {/* El botón de mostrar va fuera de la etiqueta y el campo se asocia
            por «for». Dentro, el nombre accesible del campo pasaba a ser
            «Contraseña Mostrar» y dejaba de encontrarse por su nombre. */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="password" className="text-sm text-[var(--texto-suave)]">
              Contraseña
            </label>
            <button
              type="button"
              onClick={() => setVerClave((visible) => !visible)}
              aria-pressed={verClave}
              className="text-xs text-[var(--texto-tenue)] transition hover:text-[var(--texto)]"
            >
              {verClave ? "Ocultar" : "Mostrar"}
            </button>
          </div>

          <input
            id="password"
            type={verClave ? "text" : "password"}
            name="password"
            required
            // Al entrar no se exige largo: la contraseña ya existe y pedirle
            // ocho caracteres a quien se equivocó de tecla confunde el error.
            minLength={creando ? LARGO_MINIMO : undefined}
            autoComplete={creando ? "new-password" : "current-password"}
            className="campo w-full"
          />

          {creando && (
            <span className="text-xs text-[var(--texto-tenue)]">
              Al menos {LARGO_MINIMO} caracteres. Se guarda cifrada; casAIdea no
              la puede leer.
            </span>
          )}
        </div>

        {estado.error && (
          <p className="caja-alerta text-sm">{estado.error}</p>
        )}

        <button
          disabled={ocupado}
          className="boton boton-principal w-full"
        >
          {creando
            ? registrando
              ? "Creando la cuenta…"
              : "Crear cuenta"
            : entrando
              ? "Entrando…"
              : "Iniciar sesión"}
        </button>
      </form>
    </div>
  );
}

function Pestanas({
  modo,
  onCambiar,
  deshabilitado,
}: {
  modo: Modo;
  onCambiar: (modo: Modo) => void;
  deshabilitado: boolean;
}) {
  return (
    <div className="interruptor self-stretch" role="tablist" aria-label="Entrar o crear cuenta">
      {(
        [
          ["entrar", "Ya tengo cuenta"],
          ["crear", "Crear una cuenta"],
        ] as const
      ).map(([valor, texto]) => (
        <button
          key={valor}
          type="button"
          role="tab"
          aria-selected={modo === valor}
          disabled={deshabilitado}
          onClick={() => onCambiar(valor)}
          className="interruptor-opcion flex-1"
        >
          {texto}
        </button>
      ))}
    </div>
  );
}

/**
 * Lo que se ve después de crear una cuenta.
 *
 * Reemplaza al formulario en vez de ponerse encima: dejarlo a la vista
 * invitaba a apretar «Crear cuenta» otra vez, que es justo lo que no hay que
 * hacer mientras el correo de confirmación va en camino.
 */
function CuentaCreada({
  mensaje,
  onVolver,
}: {
  mensaje: string;
  onVolver: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 text-center">
      <span aria-hidden className="text-3xl">
        ✉
      </span>
      <h2 className="font-medium">Revisa tu correo</h2>
      <p className="text-sm text-[var(--texto-suave)]">{mensaje}</p>
      <p className="text-xs text-[var(--texto-tenue)]">
        Si no llega en unos minutos, mira en spam. El enlace confirma la cuenta y
        después puedes iniciar sesión acá mismo.
      </p>
      <button onClick={onVolver} className="boton boton-secundario self-center">
        Volver a iniciar sesión
      </button>
    </div>
  );
}
