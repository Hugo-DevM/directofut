-- Bug real encontrado al probar Fase 3 parte 1: `teams` solo tenía RLS para
-- que el capitán viera su propio equipo (0001_init_identity.sql). Una
-- organización que recibe la inscripción de un equipo no podía ver el
-- nombre de ese equipo en ningún lado (ni en /dashboard/torneos/[slug]/
-- inscripciones, construido en Fase 2, ni en .../jornadas, de esta parte) —
-- el embed `teams(name)` volvía `null` por RLS, no por forma de los datos.

create or replace function public.team_has_registration_with_organization(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_tournament_registrations r
    join public.tournaments t on t.id = r.tournament_id
    where r.team_id = target_team_id
      and public.is_organization_member(t.organization_id)
  );
$$;

create policy "teams_select_registered_organizations"
  on public.teams for select
  using (public.team_has_registration_with_organization(id));

grant execute on function public.team_has_registration_with_organization(uuid) to authenticated;
