-- Fase 3 (primera parte): canchas, jornadas y partidos — el calendario,
-- todavía sin captura de resultados. Ver docs/04-BASE-DATOS.md §4.3-sexies.

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  address text,
  created_at timestamptz not null default now()
);

create table public.fields (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.matchdays (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  number integer not null,
  name text,
  created_at timestamptz not null default now(),
  unique (tournament_id, number)
);

-- Referencia a team_tournament_registrations, no a teams directamente — un
-- partido es contra el equipo tal como quedó inscrito en esa competición
-- (especificación §8.4).
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  matchday_id uuid references public.matchdays (id) on delete set null,
  home_registration_id uuid not null references public.team_tournament_registrations (id),
  away_registration_id uuid not null references public.team_tournament_registrations (id),
  field_id uuid references public.fields (id),
  scheduled_at timestamptz,
  status text not null default 'programado'
    check (status in ('programado', 'confirmado', 'jugado', 'suspendido', 'cancelado')),
  home_score integer,
  away_score integer,
  referee_id uuid references public.profiles (id),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_distinct_teams check (home_registration_id <> away_registration_id)
);

-- =============================================================================
-- Funciones auxiliares
-- =============================================================================

create or replace function public.is_tournament_member(target_tournament_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.tournaments t
    where t.id = target_tournament_id and public.is_organization_member(t.organization_id)
  );
$$;

create or replace function public.is_tournament_owner_or_manager(target_tournament_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.tournaments t
    where t.id = target_tournament_id and public.is_organization_owner_or_manager(t.organization_id)
  );
$$;

create or replace function public.is_venue_member(target_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.venues v
    where v.id = target_venue_id and public.is_organization_member(v.organization_id)
  );
$$;

create or replace function public.is_venue_owner_or_manager(target_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.venues v
    where v.id = target_venue_id and public.is_organization_owner_or_manager(v.organization_id)
  );
$$;

-- Reglas duras exigidas explícitamente (RF-033 y decisión de negocio 6):
-- un equipo no puede quedar en dos partidos al mismo horario, y una misma
-- cancha no puede tener dos partidos al mismo horario. SECURITY DEFINER
-- para ver TODOS los partidos al verificar, sin que la RLS del que llama
-- oculte un conflicto con un partido de otra organización... aunque en la
-- práctica solo importa dentro del mismo torneo/organización, es más simple
-- y seguro no depender de la RLS para esta verificación.
create or replace function public.check_match_schedule_conflicts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.scheduled_at is null then
    return new;
  end if;

  if new.field_id is not null and exists (
    select 1 from public.matches m
    where m.id <> new.id
      and m.field_id = new.field_id
      and m.scheduled_at = new.scheduled_at
      and m.status <> 'cancelado'
  ) then
    raise exception 'Ya hay un partido programado en esa cancha a esa hora.';
  end if;

  if exists (
    select 1 from public.matches m
    where m.id <> new.id
      and m.scheduled_at = new.scheduled_at
      and m.status <> 'cancelado'
      and (
        m.home_registration_id in (new.home_registration_id, new.away_registration_id)
        or m.away_registration_id in (new.home_registration_id, new.away_registration_id)
      )
  ) then
    raise exception 'Uno de los equipos ya tiene un partido programado a esa hora.';
  end if;

  return new;
end;
$$;

create trigger matches_check_schedule_conflicts
  before insert or update on public.matches
  for each row execute function public.check_match_schedule_conflicts();

create trigger matches_set_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.venues enable row level security;
alter table public.fields enable row level security;
alter table public.matchdays enable row level security;
alter table public.matches enable row level security;

create policy "venues_select_members"
  on public.venues for select
  using (public.is_organization_member(organization_id));

create policy "venues_insert_owner_or_manager"
  on public.venues for insert
  with check (public.is_organization_owner_or_manager(organization_id));

create policy "venues_update_owner_or_manager"
  on public.venues for update
  using (public.is_organization_owner_or_manager(organization_id))
  with check (public.is_organization_owner_or_manager(organization_id));

create policy "fields_select_members"
  on public.fields for select
  using (public.is_venue_member(venue_id));

create policy "fields_insert_owner_or_manager"
  on public.fields for insert
  with check (public.is_venue_owner_or_manager(venue_id));

create policy "fields_update_owner_or_manager"
  on public.fields for update
  using (public.is_venue_owner_or_manager(venue_id))
  with check (public.is_venue_owner_or_manager(venue_id));

create policy "matchdays_select_members"
  on public.matchdays for select
  using (public.is_tournament_member(tournament_id));

create policy "matchdays_insert_owner_or_manager"
  on public.matchdays for insert
  with check (public.is_tournament_owner_or_manager(tournament_id));

create policy "matchdays_update_owner_or_manager"
  on public.matchdays for update
  using (public.is_tournament_owner_or_manager(tournament_id))
  with check (public.is_tournament_owner_or_manager(tournament_id));

create policy "matches_select_members"
  on public.matches for select
  using (public.is_tournament_member(tournament_id));

create policy "matches_insert_owner_or_manager"
  on public.matches for insert
  with check (public.is_tournament_owner_or_manager(tournament_id));

create policy "matches_update_owner_or_manager"
  on public.matches for update
  using (public.is_tournament_owner_or_manager(tournament_id))
  with check (public.is_tournament_owner_or_manager(tournament_id));

-- =============================================================================
-- Privilegios
-- =============================================================================

grant select, insert, update on public.venues to authenticated;
grant select, insert, update on public.fields to authenticated;
grant select, insert, update on public.matchdays to authenticated;
grant select, insert, update on public.matches to authenticated;

grant execute on function public.is_tournament_member(uuid) to authenticated;
grant execute on function public.is_tournament_owner_or_manager(uuid) to authenticated;
grant execute on function public.is_venue_member(uuid) to authenticated;
grant execute on function public.is_venue_owner_or_manager(uuid) to authenticated;
