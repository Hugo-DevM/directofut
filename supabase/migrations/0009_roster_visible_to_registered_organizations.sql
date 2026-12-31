-- Bug real encontrado al verificar manualmente la captura de resultados
-- (Fase 3, segunda parte): `team_members` y `players` solo tenían RLS para
-- que el propio capitán viera su plantilla (0004_roster_and_registrations.sql).
-- Una organización que recibe la inscripción de un equipo no podía ver el
-- roster de jugadores de ESE equipo en ningún lado — el select de jugador al
-- capturar un gol salía vacío, mismo patrón de bug que
-- 0007_teams_visible_to_registered_organizations.sql (teams), solo que ahí no
-- se tocó team_members/players porque Fase 3 parte 1 todavía no los usaba.

create policy "team_members_select_registered_organizations"
  on public.team_members for select
  using (public.team_has_registration_with_organization(team_id));

create or replace function public.player_has_registration_with_organization(target_player_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members tm
    where tm.player_id = target_player_id
      and public.team_has_registration_with_organization(tm.team_id)
  );
$$;

create policy "players_select_registered_organizations"
  on public.players for select
  using (public.player_has_registration_with_organization(id));

grant execute on function public.player_has_registration_with_organization(uuid) to authenticated;
