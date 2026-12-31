-- Fase 3 (segunda parte): captura de resultados y goles. Ver
-- docs/04-BASE-DATOS.md §4.3-septies y docs/05-REGLAS-NEGOCIO.md decisión 9.
--
-- Conciliación de la decisión 9 (28-dic, "solo organizador/administradores
-- registran un resultado") con §5.12-bis (30-dic, árbitros con cuenta propia):
-- owner/manager siempre pueden capturar o corregir el resultado de cualquier
-- partido de su organización; además, si un partido tiene referee_id
-- asignado, ESE usuario puede capturar el resultado de ESE partido
-- específico. Un capitán nunca puede — es la prueba de seguridad obligatoria
-- de la especificación §13. Como RLS es por fila, no por columna, la
-- restricción "solo su partido asignado" se aplica con una función
-- SECURITY DEFINER (submit_match_result), no con una policy genérica de
-- UPDATE sobre matches para árbitros.

create table public.match_goals (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  team_registration_id uuid not null references public.team_tournament_registrations (id),
  player_id uuid references public.players (id),
  minute integer,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Funciones auxiliares
-- =============================================================================

create or replace function public.is_match_referee(target_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.matches m
    where m.id = target_match_id and m.referee_id = auth.uid()
  );
$$;

create or replace function public.can_manage_match_result(target_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.matches m
    where m.id = target_match_id
      and (
        public.is_tournament_owner_or_manager(m.tournament_id)
        or m.referee_id = auth.uid()
      )
  );
$$;

create or replace function public.submit_match_result(
  target_match_id uuid,
  new_home_score integer,
  new_away_score integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_status text;
begin
  if not public.can_manage_match_result(target_match_id) then
    raise exception 'No tienes permiso para capturar el resultado de este partido.';
  end if;

  select status into current_status from public.matches where id = target_match_id;

  if current_status is null then
    raise exception 'El partido no existe.';
  end if;

  if current_status = 'cancelado' then
    raise exception 'No se puede capturar el resultado de un partido cancelado.';
  end if;

  update public.matches
  set home_score = new_home_score,
      away_score = new_away_score,
      status = 'jugado'
  where id = target_match_id;
end;
$$;

-- =============================================================================
-- Row Level Security — match_goals
-- =============================================================================

alter table public.match_goals enable row level security;

create policy "match_goals_select_tournament_members"
  on public.match_goals for select
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_tournament_member(m.tournament_id)
    )
  );

create policy "match_goals_insert_managers_and_referee"
  on public.match_goals for insert
  with check (public.can_manage_match_result(match_id));

create policy "match_goals_delete_managers_and_referee"
  on public.match_goals for delete
  using (public.can_manage_match_result(match_id));

grant select, insert, delete on public.match_goals to authenticated;

grant execute on function public.is_match_referee(uuid) to authenticated;
grant execute on function public.can_manage_match_result(uuid) to authenticated;
grant execute on function public.submit_match_result(uuid, integer, integer) to authenticated;

-- =============================================================================
-- Directorio público — se amplía ahora porque ya existe quien lo consume
-- (tabla de posiciones y goleadores en /torneos/[slug]). Mismo criterio que
-- 0005_public_directory.sql.
-- =============================================================================

create policy "matches_select_anon_published"
  on public.matches for select
  to anon
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.status <> 'borrador'
    )
  );

create policy "match_goals_select_anon_published"
  on public.match_goals for select
  to anon
  using (
    exists (
      select 1 from public.matches m
      join public.tournaments t on t.id = m.tournament_id
      where m.id = match_id and t.status <> 'borrador'
    )
  );

create policy "team_tournament_registrations_select_anon_published"
  on public.team_tournament_registrations for select
  to anon
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.status <> 'borrador'
    )
  );

create policy "teams_select_anon_published"
  on public.teams for select
  to anon
  using (
    exists (
      select 1
      from public.team_tournament_registrations r
      join public.tournaments t on t.id = r.tournament_id
      where r.team_id = teams.id and t.status <> 'borrador'
    )
  );

-- Solo jugadores que ya anotaron un gol en un torneo publicado — no el
-- roster completo de un equipo, para no exponer más de lo necesario a un
-- visitante sin sesión.
create policy "players_select_anon_scorers"
  on public.players for select
  to anon
  using (
    exists (
      select 1
      from public.match_goals g
      join public.matches m on m.id = g.match_id
      join public.tournaments t on t.id = m.tournament_id
      where g.player_id = players.id and t.status <> 'borrador'
    )
  );

grant select on public.matches to anon;
grant select on public.match_goals to anon;
grant select on public.team_tournament_registrations to anon;
grant select on public.teams to anon;
grant select on public.players to anon;
