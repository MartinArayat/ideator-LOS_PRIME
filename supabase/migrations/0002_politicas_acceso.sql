-- Row Level Security: la autorización se valida en la base de datos, no en la
-- interfaz. Aunque alguien adivine el ID de un proyecto ajeno, no obtiene datos.

-- ---------------------------------------------------------------------------
-- Funciones auxiliares
-- Son SECURITY DEFINER para poder consultar proyecto_miembros sin que las
-- políticas de esa misma tabla se llamen a sí mismas en forma recursiva.
-- ---------------------------------------------------------------------------
create function public.es_miembro(p_proyecto uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.proyecto_miembros
    where proyecto_id = p_proyecto and usuario_id = auth.uid()
  );
$$;

create function public.rol_en_proyecto(p_proyecto uuid)
returns public.rol_proyecto
language sql
stable
security definer
set search_path = public
as $$
  select rol from public.proyecto_miembros
  where proyecto_id = p_proyecto and usuario_id = auth.uid();
$$;

create function public.puede_editar(p_proyecto uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.rol_en_proyecto(p_proyecto) in ('propietario', 'editor');
$$;

-- ---------------------------------------------------------------------------
-- Perfiles
-- ---------------------------------------------------------------------------
alter table public.perfiles enable row level security;

-- Se necesita buscar por correo para poder invitar a alguien a un proyecto.
create policy "perfiles visibles para usuarios autenticados"
  on public.perfiles for select
  to authenticated
  using (true);

create policy "cada usuario edita su propio perfil"
  on public.perfiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- Proyectos
-- ---------------------------------------------------------------------------
alter table public.proyectos enable row level security;

create policy "ver solo proyectos donde participo"
  on public.proyectos for select
  to authenticated
  using (public.es_miembro(id));

create policy "crear proyectos propios"
  on public.proyectos for insert
  to authenticated
  with check (creador_id = auth.uid());

create policy "editar si soy propietario o editor"
  on public.proyectos for update
  to authenticated
  using (public.puede_editar(id))
  with check (public.puede_editar(id));

create policy "eliminar solo el propietario"
  on public.proyectos for delete
  to authenticated
  using (public.rol_en_proyecto(id) = 'propietario');

-- ---------------------------------------------------------------------------
-- Membresías
-- ---------------------------------------------------------------------------
alter table public.proyecto_miembros enable row level security;

create policy "ver miembros del proyecto"
  on public.proyecto_miembros for select
  to authenticated
  using (public.es_miembro(proyecto_id));

create policy "invitar solo el propietario"
  on public.proyecto_miembros for insert
  to authenticated
  with check (public.rol_en_proyecto(proyecto_id) = 'propietario');

create policy "cambiar rol solo el propietario"
  on public.proyecto_miembros for update
  to authenticated
  using (public.rol_en_proyecto(proyecto_id) = 'propietario')
  with check (public.rol_en_proyecto(proyecto_id) = 'propietario');

create policy "quitar miembros solo el propietario"
  on public.proyecto_miembros for delete
  to authenticated
  using (public.rol_en_proyecto(proyecto_id) = 'propietario');

-- ---------------------------------------------------------------------------
-- Historial
-- Se escribe y se lee, pero nunca se modifica ni se borra: es la evidencia
-- de quién hizo cada cambio.
-- ---------------------------------------------------------------------------
alter table public.historial_cambios enable row level security;

create policy "ver historial del proyecto"
  on public.historial_cambios for select
  to authenticated
  using (public.es_miembro(proyecto_id));

create policy "registrar cambios propios"
  on public.historial_cambios for insert
  to authenticated
  with check (public.es_miembro(proyecto_id) and usuario_id = auth.uid());
