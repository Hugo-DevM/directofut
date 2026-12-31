-- Mismo bug que 0010 (match_goals), repetido en match_cards (0013) y
-- referee_fees (0014): team_registration_id no tenía on delete cascade,
-- a diferencia de match_id que sí lo tiene. Borrar una organización (que en
-- cascada intenta borrar sus torneos → inscripciones) fallaba con
-- "violates foreign key constraint ... on table match_cards/referee_fees"
-- en cuanto existía al menos una tarjeta o un arbitraje registrado —
-- bloqueaba el borrado completo de la cadena tournament →
-- team_tournament_registrations. Encontrado al limpiar datos de prueba
-- acumulados de varias sesiones de verificación manual.

alter table public.match_cards
  drop constraint match_cards_team_registration_id_fkey;

alter table public.match_cards
  add constraint match_cards_team_registration_id_fkey
  foreign key (team_registration_id)
  references public.team_tournament_registrations (id)
  on delete cascade;

alter table public.referee_fees
  drop constraint referee_fees_team_registration_id_fkey;

alter table public.referee_fees
  add constraint referee_fees_team_registration_id_fkey
  foreign key (team_registration_id)
  references public.team_tournament_registrations (id)
  on delete cascade;
