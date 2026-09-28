-- Las membresías y el historial apuntaban a auth.users, que es un esquema
-- interno y no está expuesto en la API. Por eso no se podía traer el correo
-- del usuario junto con cada fila.
--
-- Se cambian esas llaves foráneas para que apunten a public.perfiles. No se
-- pierde integridad: perfiles.id ya referencia a auth.users en cascada, así
-- que al borrar un usuario se borra su perfil y, con él, sus membresías.

alter table public.proyecto_miembros
  drop constraint proyecto_miembros_usuario_id_fkey,
  add constraint proyecto_miembros_usuario_id_fkey
    foreign key (usuario_id) references public.perfiles (id) on delete cascade;

alter table public.historial_cambios
  drop constraint historial_cambios_usuario_id_fkey,
  add constraint historial_cambios_usuario_id_fkey
    foreign key (usuario_id) references public.perfiles (id) on delete set null;
