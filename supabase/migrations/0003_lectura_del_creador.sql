-- Al crear un proyecto, la aplicación pide de vuelta la fila recién insertada.
-- En ese instante el trigger que registra la membresía del propietario todavía
-- no ha corrido, así que la política basada en es_miembro() aún no se cumple y
-- la creación falla.
--
-- Se agrega al creador como condición alternativa: siempre puede ver sus
-- propios proyectos, sin depender del orden en que corren los triggers.

drop policy "ver solo proyectos donde participo" on public.proyectos;

create policy "ver proyectos propios o donde participo"
  on public.proyectos for select
  to authenticated
  using (creador_id = auth.uid() or public.es_miembro(id));
