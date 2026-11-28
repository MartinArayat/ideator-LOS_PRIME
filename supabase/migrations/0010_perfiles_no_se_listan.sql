-- Cualquier persona registrada podía leer todos los correos.
--
-- La política de la 0002 decía `using (true)`: bastaba tener una cuenta para
-- consultar `perfiles` entero y sacar el nombre y el correo de todos los
-- usuarios de casAIdea, incluidos los de proyectos ajenos. Estaba así porque
-- invitar necesita buscar a alguien por su correo, pero «buscar uno» y
-- «listar todos» no son el mismo permiso.
--
-- Aquí se separan. La lectura queda limitada a mi propio perfil y al de
-- quienes comparten un proyecto conmigo, que es lo que las pantallas
-- necesitan para escribir un nombre al lado de un movimiento. Y buscar por
-- correo pasa a ser una función que responde de a uno, con coincidencia
-- exacta, y solo al propietario del proyecto que está invitando.

-- ---------------------------------------------------------------------------
-- Leer perfiles
-- ---------------------------------------------------------------------------
drop policy "perfiles visibles para usuarios autenticados" on public.perfiles;

create policy "ver mi perfil y el de quienes comparten proyecto conmigo"
  on public.perfiles for select
  to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.proyecto_miembros mio
      join public.proyecto_miembros otro on otro.proyecto_id = mio.proyecto_id
      where mio.usuario_id = auth.uid()
        and mio.estado = 'activo'
        and otro.usuario_id = perfiles.id
    )
  );

-- La invitación sin contestar queda cubierta por el `otro` de arriba, sin
-- pedirle estado: el propietario tiene que poder ver a quién invitó mientras
-- esa persona no responde.

-- ---------------------------------------------------------------------------
-- Buscar a quién invitar
--
-- Devuelve el identificador de una coincidencia exacta y nada más. No acepta
-- búsquedas parciales ni devuelve listas, así que no sirve para recorrer el
-- padrón de usuarios.
--
-- Exige ser propietario del proyecto al que se está invitando. Sin eso,
-- cualquiera con una cuenta podría ir probando correos para averiguar quién
-- está registrado, que es la misma fuga por otra puerta.
-- ---------------------------------------------------------------------------
create function public.buscar_perfil_por_correo(p_proyecto uuid, p_email text)
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  encontrado uuid;
begin
  if public.rol_en_proyecto(p_proyecto) <> 'propietario' then
    raise exception 'Solo el propietario del proyecto puede invitar personas.';
  end if;

  select id into encontrado
  from public.perfiles
  where email = lower(trim(p_email));

  return encontrado;
end;
$$;

revoke all on function public.buscar_perfil_por_correo(uuid, text) from public, anon;
grant execute on function public.buscar_perfil_por_correo(uuid, text) to authenticated;
