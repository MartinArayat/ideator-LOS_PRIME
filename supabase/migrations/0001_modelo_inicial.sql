-- Modelo de datos inicial de Ideator.
-- Cubre usuarios, proyectos privados, membresías con rol e historial de cambios.

-- ---------------------------------------------------------------------------
-- Perfiles
-- Copia local de los usuarios de auth.users, para poder invitar por correo
-- sin exponer el esquema de autenticación.
-- ---------------------------------------------------------------------------
create table public.perfiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  nombre      text,
  creado_en   timestamptz not null default now()
);

-- Cada usuario nuevo de auth.users obtiene su perfil automáticamente.
create function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, email, nombre)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'user_name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- ---------------------------------------------------------------------------
-- Proyectos
-- El avance de las 5 etapas vive en `estado`, un JSON que crece etapa a etapa.
-- ---------------------------------------------------------------------------
create table public.proyectos (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null check (char_length(trim(nombre)) between 1 and 120),
  descripcion    text check (char_length(descripcion) <= 2000),
  creador_id     uuid not null references auth.users (id) on delete restrict,
  estado         jsonb not null default '{}'::jsonb,
  etapa_actual   smallint not null default 1 check (etapa_actual between 1 and 6),
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index proyectos_creador_idx on public.proyectos (creador_id);

-- ---------------------------------------------------------------------------
-- Membresías
-- Un proyecto es privado: solo se ve si existe una fila aquí.
-- ---------------------------------------------------------------------------
create type public.rol_proyecto as enum ('propietario', 'editor', 'lector');

create table public.proyecto_miembros (
  proyecto_id  uuid not null references public.proyectos (id) on delete cascade,
  usuario_id   uuid not null references auth.users (id) on delete cascade,
  rol          public.rol_proyecto not null default 'lector',
  invitado_por uuid references auth.users (id) on delete set null,
  creado_en    timestamptz not null default now(),
  primary key (proyecto_id, usuario_id)
);

create index proyecto_miembros_usuario_idx on public.proyecto_miembros (usuario_id);

-- Quien crea el proyecto queda como propietario.
create function public.asignar_propietario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.proyecto_miembros (proyecto_id, usuario_id, rol)
  values (new.id, new.creador_id, 'propietario');
  return new;
end;
$$;

create trigger al_crear_proyecto
  after insert on public.proyectos
  for each row execute function public.asignar_propietario();

-- ---------------------------------------------------------------------------
-- Historial de cambios (trazabilidad)
-- ---------------------------------------------------------------------------
create table public.historial_cambios (
  id          bigint generated always as identity primary key,
  proyecto_id uuid not null references public.proyectos (id) on delete cascade,
  usuario_id  uuid references auth.users (id) on delete set null,
  accion      text not null,
  detalle     jsonb not null default '{}'::jsonb,
  creado_en   timestamptz not null default now()
);

create index historial_proyecto_idx on public.historial_cambios (proyecto_id, creado_en desc);
