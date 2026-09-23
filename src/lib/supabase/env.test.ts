import { afterEach, describe, expect, it } from "vitest";
import { getSupabaseEnv } from "./env";

const URL_VALIDA = "https://ejemplo.supabase.co";
const CLAVE_VALIDA = "sb_publishable_ejemplo";

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
});

describe("getSupabaseEnv", () => {
  it("devuelve la configuración cuando las variables están definidas", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = URL_VALIDA;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = CLAVE_VALIDA;

    expect(getSupabaseEnv()).toEqual({
      url: URL_VALIDA,
      publishableKey: CLAVE_VALIDA,
    });
  });

  it("falla con un mensaje claro cuando falta la URL", () => {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = CLAVE_VALIDA;

    expect(() => getSupabaseEnv()).toThrowError(/Faltan variables de entorno/);
  });

  it("falla con un mensaje claro cuando falta la clave", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = URL_VALIDA;

    expect(() => getSupabaseEnv()).toThrowError(/Faltan variables de entorno/);
  });
});
