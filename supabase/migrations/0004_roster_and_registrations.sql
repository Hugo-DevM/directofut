-- Fase 2 (segunda parte): roster de jugadores e inscripciones de equipos
-- a torneos. Ver docs/04-BASE-DATOS.md §4.3-quáter.

create table public.players (
  id uuid primary key default gen_random_uuid(),
  captain_id uuid not null references public.profiles (id) on delete cascade,
  first_name text not null,
  last_name text not null,
  jersey_number integer,
  position text,
  photo_url text,
  created_at timestamptz not null default now()
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  status text not null default 'activo' check (status in ('activo', 'baja')),
  created_at timestamptz not null default now(),
  unique (team_id, player_id)
);

create table public.team_tournament_registrations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  status text not null default 'pendiente'
    check (status in ('pendiente', 'aprobada', 'rechazada', 'pendiente_pago', 'pagada', 'cancelada')),
  requested_by uuid not null references public.profiles (id) default auth.uid(),
  requested_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  notes text,
  unique (team_id, tournament_id)
);

create table public.registration_payments (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.team_tournament_registrations (id) on delete cascade,
  amount numeric(10, 2) not null,
  method text,
  reference text,
  confirmed_by uuid not null references public.profiles (id) default auth.uid(),
  confirmed_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Funciones auxiliares
-- =============================================================================

create or replace function public.is_team_captain(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.teams t
    where t.id = target_team_id and t.captain_id = auth.uid()
  );
$$;

create or replace function public.can_view_registration(target_registration_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.team_tournament_registrations r
    join public.teams t on t.id = r.team_id
    join public.tournaments tr on tr.id = r.tournament_id
    where r.id = target_registration_id
      and (t.captain_id = auth.uid() or public.is_organization_member(tr.organization_id))
  );
$$;

-- Un solo pago de confirmación por ahora (sin pagos parciales, fuera del
-- alcance de esta parte): registrar uno marca la inscripción como pagada.
create or replace function public.mark_registration_paid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.team_tournament_registrations
  set status = 'pagada'
  where id = new.registration_id;
  return new;
end;
$$;

create trigger registration_payments_mark_paid
  after insert on public.registration_payments
  for each row execute function public.mark_registration_paid();

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.players enable row level security;
alter table public.team_members enable row level security;
alter table public.team_tournament_registrations enable row level security;
alter table public.registration_payments enable row level security;

create policy "players_select_own"
  on public.players for select
  using (captain_id = auth.uid());

create policy "players_insert_own"
  on public.players for insert
  with check (captain_id = auth.uid());

create policy "players_update_own"
  on public.players for update
  using (captain_id = auth.uid())
  with check (captain_id = auth.uid());

create policy "players_delete_own"
  on public.players for delete
  using (captain_id = auth.uid());

create policy "team_members_select_own_team"
  on public.team_members for select
  using (public.is_team_captain(team_id));

create policy "team_members_insert_own_team"
  on public.team_members for insert
  with check (
    public.is_team_captain(team_id)
    and exists (
      select 1 from public.players p
      where p.id = player_id and p.captain_id = auth.uid()
    )
  );

create policy "team_members_update_own_team"
  on public.team_members for update
  using (public.is_team_captain(team_id))
  with check (public.is_team_captain(team_id));

-- El capitán no es miembro de ninguna organización, así que sin esta policy
-- no podría ver ningún torneo para solicitar inscripción. No es información
-- sensible (nombre, fechas, cuota, reglas) — está pensada para publicarse.
create policy "tournaments_select_authenticated_published"
  on public.tournaments for select
  to authenticated
  using (status <> 'borrador');

create policy "registrations_select_captain_or_org_member"
  on public.team_tournament_registrations for select
  using (
    public.is_team_captain(team_id)
    or exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and public.is_organization_member(t.organization_id)
    )
  );

create policy "registrations_insert_captain"
  on public.team_tournament_registrations for insert
  with check (
    public.is_team_captain(team_id)
    and requested_by = auth.uid()
  );

create policy "registrations_update_org_manager"
  on public.team_tournament_registrations for update
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and public.is_organization_owner_or_manager(t.organization_id)
    )
  )
  with check (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and public.is_organization_owner_or_manager(t.organization_id)
    )
  );

-- El capitán solo puede cancelar su propia solicitud, y solo mientras siga
-- pendiente de revisión (USING mira la fila actual, WITH CHECK la nueva).
create policy "registrations_captain_cancel_pending"
  on public.team_tournament_registrations for update
  using (
    status = 'pendiente'
    and public.is_team_captain(team_id)
  )
  with check (
    status = 'cancelada'
    and public.is_team_captain(team_id)
  );

create policy "registration_payments_select_visible"
  on public.registration_payments for select
  using (public.can_view_registration(registration_id));

-- El capitán nunca se autoconfirma el pago — solo owner/manager de la
-- organización dueña del torneo de esa inscripción.
create policy "registration_payments_insert_org_manager"
  on public.registration_payments for insert
  with check (
    exists (
      select 1
      from public.team_tournament_registrations r
      join public.tournaments t on t.id = r.tournament_id
      where r.id = registration_id
        and public.is_organization_owner_or_manager(t.organization_id)
    )
    and confirmed_by = auth.uid()
  );

-- =============================================================================
-- Privilegios
-- =============================================================================

grant select, insert, update, delete on public.players to authenticated;
grant select, insert, update on public.team_members to authenticated;
grant select, insert, update on public.team_tournament_registrations to authenticated;
grant select, insert on public.registration_payments to authenticated;

grant execute on function public.is_team_captain(uuid) to authenticated;
grant execute on function public.can_view_registration(uuid) to authenticated;
