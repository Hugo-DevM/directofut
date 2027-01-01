-- Bug real descubierto al verificar el panel del capitán (docs/04-BASE-DATOS.md
-- §4.3-terdecies, resumen "en curso"). Las policies de "directorio
-- público" (0005_public_directory.sql, 0008_match_results.sql) se
-- escribieron "to anon" pensando solo en visitantes sin sesión, pero su
-- condición (`using`) no depende de quién pregunta — solo de que el
-- torneo no esté en 'borrador'. Consecuencia no prevista: un capitán con
-- sesión (authenticated, sin ser miembro de la organización) veía MENOS
-- que un visitante anónimo — no podía ver los partidos, goleadores, ni el
-- nombre de los equipos rivales de un torneo en el que su propio equipo
-- participa. Se descubrió al construir el resumen "en curso" del capitán:
-- la tabla de posiciones y el próximo partido salían vacíos porque
-- `matches`/`team_tournament_registrations`/`teams` no eran visibles para
-- esa sesión.
--
-- Se amplía el alcance de las policies ya escritas de `anon` a `public`
-- (incluye `authenticated`) en vez de escribir policies nuevas duplicadas
-- — el criterio de visibilidad es el mismo para cualquiera, con o sin
-- sesión. Los GRANT de tabla a `authenticated` ya existían desde antes
-- para las siete tablas (0001/0003/0004/0006/0008) — solo faltaba ampliar
-- el rol de la RLS, no el privilegio de la tabla.

alter policy "tournaments_select_anon_published" on public.tournaments to public;
alter policy "organizations_select_public" on public.organizations to public;
alter policy "matches_select_anon_published" on public.matches to public;
alter policy "match_goals_select_anon_published" on public.match_goals to public;
alter policy "team_tournament_registrations_select_anon_published" on public.team_tournament_registrations to public;
alter policy "teams_select_anon_published" on public.teams to public;
alter policy "players_select_anon_scorers" on public.players to public;
