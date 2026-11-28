-- El estado final no cabía en la restricción.
--
-- La 0001 limitó `etapa_actual` a 1..6, cuando el proyecto tenía cinco etapas
-- y el último valor era el estado final. Al pasar a seis etapas, el estado
-- final pasó a ser 7 y la restricción se quedó donde estaba.
--
-- El efecto era invisible hasta el último paso: generar los documentos
-- escribe `etapa_actual = 7`, la base rechazaba la escritura y la aplicación
-- decía «No se pudo guardar el documento» sin más. Los documentos se
-- generaban bien; lo que fallaba era guardarlos.

alter table public.proyectos
  drop constraint if exists proyectos_etapa_actual_check;

alter table public.proyectos
  add constraint proyectos_etapa_actual_check
  check (etapa_actual between 1 and 7);
