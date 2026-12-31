-- Fase 2 (primera parte): temporadas y torneos.
-- La "categoría" no es una tabla aparte — sus atributos (sexo, nivel,
-- edad, reglas adicionales) viven directo en el torneo. Ver
-- docs/05-REGLAS-NEGOCIO.md §5.12-ter para el porqué.

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now()
);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  season_id uuid references public.seasons (id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  location text,
  starts_on date,
  ends_on date,
  status text not null default 'borrador'
    check (status in ('borrador', 'inscripciones_abiertas', 'en_curso', 'finalizado', 'cancelado')),
  min_teams integer,
  max_teams integer,
  format text not null check (format in ('round_robin_1', 'round_robin_2', 'knockout')),
  points_win integer not null default 3,
  points_draw integer not null default 1,
  points_loss integer not null default 0,
  sex text not null check (sex in ('varonil', 'femenil', 'mixto')),
  level text[] not null default '{}',
  age_min integer,
  age_max integer,
  additional_rules text,
  registration_fee numeric(10, 2),
  registration_instructions text,
  created_by uuid not null references public.profiles (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tournaments_level_subset
    check (level <@ array['bajo', 'intermedio', 'avanzado', 'libre']::text[]),
  constraint tournaments_level_not_empty check (cardinality(level) > 0)
);

-- =============================================================================
-- Funciones y triggers
-- =============================================================================

-- SECURITY DEFINER: necesita ver TODOS los torneos (de cualquier
-- organización) para garantizar un slug único global, sin que la RLS de
-- "solo miembros ven su organización" le oculte torneos ajenos durante la
-- verificación de colisión.
create or replace function public.set_tournament_slug()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_slug text;
  candidate_slug text;
  attempt int := 0;
begin
  if new.slug is not null and new.slug <> '' then
    return new;
  end if;

  base_slug := trim(both '-' from regexp_replace(lower(new.name), '[^a-z0-9]+', '-', 'g'));
  if base_slug = '' then
    base_slug := 'torneo';
  end if;
  candidate_slug := base_slug;

  loop
    if not exists (select 1 from public.tournaments where slug = candidate_slug) then
      new.slug := candidate_slug;
      exit;
    end if;

    attempt := attempt + 1;
    if attempt > 5 then
      raise exception 'No se pudo generar un identificador único para el torneo.';
    end if;
    candidate_slug := base_slug || '-' || substr(gen_random_uuid()::text, 1, 4);
  end loop;

  return new;
end;
$$;

create trigger tournaments_set_slug
  before insert on public.tournaments
  for each row execute function public.set_tournament_slug();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tournaments_set_updated_at
  before update on public.tournaments
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.seasons enable row level security;
alter table public.tournaments enable row level security;

create policy "seasons_select_members"
  on public.seasons for select
  using (public.is_organization_member(organization_id));

create policy "seasons_insert_owner_or_manager"
  on public.seasons for insert
  with check (public.is_organization_owner_or_manager(organization_id));

create policy "seasons_update_owner_or_manager"
  on public.seasons for update
  using (public.is_organization_owner_or_manager(organization_id))
  with check (public.is_organization_owner_or_manager(organization_id));

create policy "tournaments_select_members"
  on public.tournaments for select
  using (public.is_organization_member(organization_id));

create policy "tournaments_insert_owner_or_manager"
  on public.tournaments for insert
  with check (public.is_organization_owner_or_manager(organization_id));

create policy "tournaments_update_owner_or_manager"
  on public.tournaments for update
  using (public.is_organization_owner_or_manager(organization_id))
  with check (public.is_organization_owner_or_manager(organization_id));

-- =============================================================================
-- Privilegios
-- =============================================================================

grant select, insert, update on public.seasons to authenticated;
grant select, insert, update on public.tournaments to authenticated;
