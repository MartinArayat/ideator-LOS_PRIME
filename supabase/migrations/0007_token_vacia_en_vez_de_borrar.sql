-- Corrige la 0006, que dejaba el inicio de sesión inservible.
--
-- La 0006 borraba `email` y `phone` del token con el operador `-`. El
-- servicio de autenticación valida lo que devuelve el hook contra un esquema
-- fijo que exige que esas claves existan, así que al faltar no emitía ningún
-- token y el login fallaba por completo, tanto el de GitHub como el de correo
-- y contraseña.
--
-- Borrar una clave y vaciarla no son lo mismo para un validador. Aquí se
-- vacían: la clave sigue estando, el esquema queda conforme y el dato
-- personal desaparece igual, que era el único objetivo.

create or replace function public.token_sin_datos_personales(event jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  claims jsonb;
begin
  claims := event -> 'claims';

  -- Se vacían, no se borran: el esquema del hook exige que existan.
  claims := jsonb_set(claims, '{email}', '""'::jsonb);
  claims := jsonb_set(claims, '{phone}', '""'::jsonb);

  -- Lo que llega del proveedor de identidad. En GitHub trae correo, nombre y
  -- foto. Se reemplaza por un objeto vacío por la misma razón.
  claims := jsonb_set(claims, '{user_metadata}', '{}'::jsonb);

  -- app_metadata se conserva: lleva el proveedor usado para entrar, que no
  -- identifica a nadie y los clientes de Supabase sí consultan.

  return jsonb_set(event, '{claims}', claims);
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.token_sin_datos_personales(jsonb) to supabase_auth_admin;
revoke all on function public.token_sin_datos_personales(jsonb) from public, anon, authenticated;
