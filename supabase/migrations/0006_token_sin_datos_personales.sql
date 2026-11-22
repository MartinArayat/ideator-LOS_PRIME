-- Saca los datos personales del token de sesión.
--
-- El token de acceso es un JWT: viaja en cada petición y su contenido está
-- firmado, no cifrado. Cualquiera que lo copie del navegador y lo pegue en un
-- decodificador lee el payload entero. Por defecto Supabase mete ahí el correo
-- de la persona, su teléfono y el user_metadata del proveedor de identidad,
-- que en el caso de GitHub incluye el correo, el nombre y la foto.
--
-- Nada de eso hace falta para autorizar. Las políticas RLS de este proyecto
-- se apoyan solo en `auth.uid()`, y el correo, cuando se necesita (invitar a
-- alguien, mostrar quién hizo un cambio), se lee de `public.perfiles` con las
-- políticas puestas. El identificador que queda en el token es el `sub`: un
-- UUID opaco que no dice nada de quién es la persona.
--
-- Esta función es un Custom Access Token Hook. No basta con crearla: hay que
-- activarla en el panel de Supabase, en Authentication → Auth Hooks →
-- Customize Access Token, apuntando a `public.token_sin_datos_personales`.
-- Mientras no esté activada, la función existe pero no se ejecuta.
--
-- OJO: esta versión borraba las claves y eso rompe el inicio de sesión. La
-- corrige la 0007, que las vacía en vez de borrarlas. Si estás montando el
-- proyecto desde cero, ejecuta las dos en orden.

create or replace function public.token_sin_datos_personales(event jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  claims jsonb;
begin
  claims := event -> 'claims';

  -- Los datos personales que Supabase agrega por su cuenta.
  claims := claims - 'email' - 'phone';
  claims := claims - 'email_verified' - 'phone_verified';

  -- Lo que llega del proveedor de identidad. En GitHub trae correo, nombre y
  -- foto; se reemplaza por un objeto vacío en vez de borrarse, porque los
  -- clientes de Supabase esperan que la clave exista.
  claims := jsonb_set(claims, '{user_metadata}', '{}'::jsonb);

  -- app_metadata se conserva: lleva el proveedor usado para entrar, que no
  -- identifica a nadie y los clientes sí consultan.

  return jsonb_set(event, '{claims}', claims);
end;
$$;

-- El hook lo ejecuta el servicio de autenticación, no la persona que entra.
-- Dejarla accesible desde la API REST sería exponer una función que recibe y
-- devuelve claims de sesión.
grant usage on schema public to supabase_auth_admin;
grant execute on function public.token_sin_datos_personales(jsonb) to supabase_auth_admin;
revoke all on function public.token_sin_datos_personales(jsonb) from public, anon, authenticated;
