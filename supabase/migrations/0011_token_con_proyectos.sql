-- El token dice a qué proyectos pertenece quien lo trae.
--
-- Hasta ahora el JWT solo decía quién eras, y la pertenencia se consultaba en
-- cada query. Esto agrega la lista de proyectos como un claim más.
--
-- Lo que NO cambia es la autorización. Las políticas de RLS siguen llamando a
-- `es_miembro()`, que consulta la tabla. El claim es informativo.
--
-- Esa separación es deliberada y es lo que hace que esto sea gratis. Un token
-- es una foto del momento en que se emitió: si la autorización se apoyara en
-- él, quitarle el acceso a alguien no surtiría efecto hasta que expirara, y un
-- cambio de rol tampoco. Consultando la tabla, revocar es inmediato; el claim
-- sirve para que el cliente sepa de entrada dónde participa, sin pedirlo.
--
-- El hook corre como `supabase_auth_admin`, que no es el usuario autenticado,
-- así que la función pasa a SECURITY DEFINER para poder leer la tabla sin
-- chocar con sus políticas.
--
-- Se agrega un claim y no se quita ninguno. La 0006 dejó el inicio de sesión
-- inservible por borrar claves que el validador del hook exige, y esa lección
-- vale para cualquier cambio en esta función.

create or replace function public.token_sin_datos_personales(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  claims jsonb;
  proyectos jsonb;
begin
  claims := event -> 'claims';

  -- Se vacían, no se borran: el esquema del hook exige que existan.
  claims := jsonb_set(claims, '{email}', '""'::jsonb);
  claims := jsonb_set(claims, '{phone}', '""'::jsonb);

  -- Lo que llega del proveedor de identidad. En GitHub trae correo, nombre y
  -- foto. Se reemplaza por un objeto vacío por la misma razón.
  claims := jsonb_set(claims, '{user_metadata}', '{}'::jsonb);

  -- Los proyectos donde participa de verdad. Una invitación sin contestar no
  -- cuenta: todavía no da acceso a nada, y ponerla aquí diría lo contrario.
  select coalesce(jsonb_agg(proyecto_id order by creado_en), '[]'::jsonb)
    into proyectos
    from public.proyecto_miembros
   where usuario_id = (event ->> 'user_id')::uuid
     and estado = 'activo';

  claims := jsonb_set(claims, '{proyectos}', proyectos);

  -- app_metadata se conserva: lleva el proveedor usado para entrar, que no
  -- identifica a nadie y los clientes de Supabase sí consultan.

  return jsonb_set(event, '{claims}', claims);
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.token_sin_datos_personales(jsonb) to supabase_auth_admin;
revoke all on function public.token_sin_datos_personales(jsonb) from public, anon, authenticated;
