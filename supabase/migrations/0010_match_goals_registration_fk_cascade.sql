-- Bug real encontrado al limpiar los datos de la verificación manual de
-- Fase 3 segunda parte: `match_goals.team_registration_id` (0008) no tenía
-- `on delete cascade`, a diferencia de `match_id` que sí lo tiene. Borrar una
-- organización (que en cascada intenta borrar sus torneos → inscripciones)
-- fallaba con "violates foreign key constraint ... on table match_goals" en
-- cuanto existía al menos un gol registrado — bloqueaba el borrado completo
-- de la cadena tournament → team_tournament_registrations, no solo de
-- match_goals. player_id se deja tal cual (sin cascada): bloquear el borrado
-- de un jugador con goles ya registrados coincide con la decisión de negocio
-- 7 (no se puede eliminar a quien ya tiene historial).

alter table public.match_goals
  drop constraint match_goals_team_registration_id_fkey;

alter table public.match_goals
  add constraint match_goals_team_registration_id_fkey
  foreign key (team_registration_id)
  references public.team_tournament_registrations (id)
  on delete cascade;
