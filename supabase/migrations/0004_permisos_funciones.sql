-- Cierra los avisos del linter de Supabase sobre funciones SECURITY DEFINER
-- expuestas en la API REST.
--
-- Postgres concede EXECUTE a PUBLIC por defecto, así que toda función queda
-- disponible en /rest/v1/rpc/. Aquí se deja cada una accesible solo para quien
-- realmente la necesita.

-- Funciones de trigger: nunca deben llamarse desde la API.
-- Los triggers siguen funcionando, porque se ejecutan con los permisos del
-- dueño de la tabla y no del usuario que hace la petición.
revoke all on function public.crear_perfil() from public, anon, authenticated;
revoke all on function public.asignar_propietario() from public, anon, authenticated;

-- Funciones de permisos: las usan las políticas RLS, que se evalúan con el rol
-- del usuario autenticado. Por eso `authenticated` conserva EXECUTE, pero se le
-- quita a los visitantes anónimos.
revoke all on function public.es_miembro(uuid) from public, anon;
revoke all on function public.rol_en_proyecto(uuid) from public, anon;
revoke all on function public.puede_editar(uuid) from public, anon;

grant execute on function public.es_miembro(uuid) to authenticated;
grant execute on function public.rol_en_proyecto(uuid) to authenticated;
grant execute on function public.puede_editar(uuid) to authenticated;
