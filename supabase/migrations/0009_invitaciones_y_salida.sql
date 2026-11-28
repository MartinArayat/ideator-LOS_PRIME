-- Invitar deja de ser meter a alguien a la fuerza.
--
-- Hasta ahora invitar era un insert en `proyecto_miembros`: la persona
-- aparecía dentro del proyecto sin enterarse y sin poder decir que no. Y una
-- vez dentro no había forma de salir, porque la única política de borrado es
-- la del propietario quitando a otros.
--
-- Aquí una membresía pasa a tener dos estados. `pendiente` es una invitación
-- que todavía no se contesta y no da acceso a nada. `activo` es participar de
-- verdad. Las filas que ya existían quedan activas: nadie pierde acceso por
-- esta migración.

-- ---------------------------------------------------------------------------
-- El estado de la membresía
-- ---------------------------------------------------------------------------
create type public.estado_miembro as enum ('pendiente', 'activo');

-- Se agrega con `activo` para que las membresías existentes no cambien, y
-- recién después se deja `pendiente` como valor por defecto: de ahí en
-- adelante, toda invitación nueva nace sin contestar.
alter table public.proyecto_miembros
  add column estado public.estado_miembro not null default 'activo';

alter table public.proyecto_miembros
  alter column estado set default 'pendiente';

-- Buscar las invitaciones de una persona es la consulta de la bandeja.
create index proyecto_miembros_pendientes_idx
  on public.proyecto_miembros (usuario_id)
  where estado = 'pendiente';

-- ---------------------------------------------------------------------------
-- Quien crea un proyecto no se invita a sí mismo
-- ---------------------------------------------------------------------------
create or replace function public.asignar_propietario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.proyecto_miembros (proyecto_id, usuario_id, rol, estado)
  values (new.id, new.creador_id, 'propietario', 'activo');
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Ser miembro ahora exige haber aceptado
--
-- Este es el cambio que de verdad cierra la puerta: `es_miembro` y
-- `rol_en_proyecto` son las funciones en las que se apoyan casi todas las
-- políticas, así que basta con pedirles el estado activo para que una
-- invitación sin contestar no vea el proyecto, ni su historial, ni sus
-- miembros, ni pueda editar nada.
-- ---------------------------------------------------------------------------
create or replace function public.es_miembro(p_proyecto uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.proyecto_miembros
    where proyecto_id = p_proyecto
      and usuario_id = auth.uid()
      and estado = 'activo'
  );
$$;

create or replace function public.rol_en_proyecto(p_proyecto uuid)
returns public.rol_proyecto
language sql
stable
security definer
set search_path = public
as $$
  select rol from public.proyecto_miembros
  where proyecto_id = p_proyecto
    and usuario_id = auth.uid()
    and estado = 'activo';
$$;

-- ---------------------------------------------------------------------------
-- La bandeja de invitaciones
--
-- Es una función y no una política de lectura sobre `proyectos` a propósito.
-- Para contestar una invitación hace falta saber el nombre del proyecto y
-- quién invita, nada más. Dejar que una invitación sin aceptar leyera la fila
-- del proyecto le daría también el JSON con las seis etapas completas, que es
-- justo el contenido que todavía no le corresponde ver.
-- ---------------------------------------------------------------------------
create function public.mis_invitaciones()
returns table (
  proyecto_id uuid,
  nombre text,
  rol public.rol_proyecto,
  invitado_por text,
  creado_en timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    m.proyecto_id,
    p.nombre,
    m.rol,
    coalesce(quien.nombre, split_part(quien.email, '@', 1)),
    m.creado_en
  from public.proyecto_miembros m
  join public.proyectos p on p.id = m.proyecto_id
  left join public.perfiles quien on quien.id = m.invitado_por
  where m.usuario_id = auth.uid()
    and m.estado = 'pendiente'
  order by m.creado_en desc;
$$;

-- ---------------------------------------------------------------------------
-- Contestar una invitación
--
-- Son funciones y no políticas de update porque la regla que importa no es
-- «puede escribir esta fila», es «puede pasar de pendiente a activo, y nada
-- más». Expresada como política habría que impedir además que de paso se
-- cambie el rol; escrita así, el rol ni se toca.
-- ---------------------------------------------------------------------------
create function public.aceptar_invitacion(p_proyecto uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.proyecto_miembros
  set estado = 'activo'
  where proyecto_id = p_proyecto
    and usuario_id = auth.uid()
    and estado = 'pendiente';

  if not found then
    raise exception 'No hay una invitación pendiente a ese proyecto.';
  end if;
end;
$$;

create function public.rechazar_invitacion(p_proyecto uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.proyecto_miembros
  where proyecto_id = p_proyecto
    and usuario_id = auth.uid()
    and estado = 'pendiente';

  if not found then
    raise exception 'No hay una invitación pendiente a ese proyecto.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Salir del proyecto
--
-- El propietario no puede salir sin más: su proyecto quedaría sin nadie que
-- pueda invitar, cambiar roles ni borrarlo. Primero traspasa la propiedad, o
-- elimina el proyecto.
-- ---------------------------------------------------------------------------
create function public.salir_del_proyecto(p_proyecto uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  mi_rol public.rol_proyecto;
begin
  select rol into mi_rol
  from public.proyecto_miembros
  where proyecto_id = p_proyecto
    and usuario_id = auth.uid()
    and estado = 'activo';

  if mi_rol is null then
    raise exception 'No participas en ese proyecto.';
  end if;

  if mi_rol = 'propietario' then
    raise exception 'El propietario no puede salir: primero traspasa la propiedad o elimina el proyecto.';
  end if;

  delete from public.proyecto_miembros
  where proyecto_id = p_proyecto and usuario_id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- Traspasar la propiedad
--
-- Es lo que le falta al propietario para poder salir. Quien recibe tiene que
-- estar ya dentro y haber aceptado: no se le puede dejar un proyecto a quien
-- ni siquiera contestó la invitación.
-- ---------------------------------------------------------------------------
create function public.traspasar_propiedad(p_proyecto uuid, p_nuevo uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.rol_en_proyecto(p_proyecto) <> 'propietario' then
    raise exception 'Solo el propietario puede traspasar la propiedad.';
  end if;

  if p_nuevo = auth.uid() then
    raise exception 'Ya eres el propietario de este proyecto.';
  end if;

  if not exists (
    select 1 from public.proyecto_miembros
    where proyecto_id = p_proyecto
      and usuario_id = p_nuevo
      and estado = 'activo'
  ) then
    raise exception 'Esa persona todavía no participa en el proyecto.';
  end if;

  update public.proyecto_miembros
  set rol = 'propietario'
  where proyecto_id = p_proyecto and usuario_id = p_nuevo;

  update public.proyecto_miembros
  set rol = 'editor'
  where proyecto_id = p_proyecto and usuario_id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
--
-- Las funciones son SECURITY DEFINER: se ejecutan con los privilegios de su
-- dueño, así que hay que entregarlas solo a quien ha iniciado sesión. Cada una
-- filtra por auth.uid() internamente, de modo que nadie puede contestar la
-- invitación de otro ni sacar a nadie del proyecto llamándolas directo.
-- ---------------------------------------------------------------------------
revoke all on function public.mis_invitaciones() from public, anon;
revoke all on function public.aceptar_invitacion(uuid) from public, anon;
revoke all on function public.rechazar_invitacion(uuid) from public, anon;
revoke all on function public.salir_del_proyecto(uuid) from public, anon;
revoke all on function public.traspasar_propiedad(uuid, uuid) from public, anon;

grant execute on function public.mis_invitaciones() to authenticated;
grant execute on function public.aceptar_invitacion(uuid) to authenticated;
grant execute on function public.rechazar_invitacion(uuid) to authenticated;
grant execute on function public.salir_del_proyecto(uuid) to authenticated;
grant execute on function public.traspasar_propiedad(uuid, uuid) to authenticated;
