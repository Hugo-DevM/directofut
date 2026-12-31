-- Fase 4 (adelantada a petición explícita del usuario): pago de arbitraje.
-- Ver docs/04-BASE-DATOS.md §4.3-decies, docs/05-REGLAS-NEGOCIO.md §5.6 y
-- docs/09-DECISIONES-TECNICAS.md D-042.
--
-- Modelo confirmado con el usuario: "cada equipo paga su arbitraje" — no es
-- un solo importe dividido entre los dos equipos, es una obligación
-- independiente por equipo y partido (típicamente el mismo monto para
-- ambos, ej. $450, pero registrado y pagado por separado). Por eso
-- referee_fees tiene una fila por (match_id, team_registration_id), no una
-- fila por partido.
--
-- Asimetría deliberada de permisos: a diferencia de goles/tarjetas, el
-- árbitro asignado NUNCA puede insertar un pago ni crear/editar su propio
-- importe de arbitraje — es quien recibe ese dinero, así que autoconfirmarse
-- el pago sería el mismo conflicto de interés que ya se evita con los
-- capitanes en registration_payments. Solo owner/manager pueden escribir;
-- el árbitro (y cualquier miembro de la organización) solo puede leer.

create table public.referee_fees (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  team_registration_id uuid not null references public.team_tournament_registrations (id),
  amount numeric(10, 2) not null check (amount >= 0),
  status text not null default 'pendiente'
    check (status in ('pendiente', 'parcial', 'pagado', 'exento')),
  notes text,
  created_by uuid not null references public.profiles (id) default auth.uid(),
  created_at timestamptz not null default now(),
  unique (match_id, team_registration_id)
);

create table public.referee_payments (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references public.referee_fees (id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  method text,
  reference text,
  notes text,
  confirmed_by uuid not null references public.profiles (id) default auth.uid(),
  confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Funciones auxiliares
-- =============================================================================

-- Estado derivado de la suma de pagos contra el importe — 'exento' es la
-- única excepción manual (el organizador la fija con set_referee_fee_exempt
-- y esta función la reemplaza de inmediato si entra un pago real).
create or replace function public.recompute_referee_fee_status(target_fee_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  fee_amount numeric(10, 2);
  paid numeric(10, 2);
begin
  select amount into fee_amount from public.referee_fees where id = target_fee_id;

  if fee_amount is null then
    return;
  end if;

  select coalesce(sum(amount), 0) into paid
  from public.referee_payments
  where fee_id = target_fee_id;

  update public.referee_fees
  set status = case
    when paid <= 0 then 'pendiente'
    when paid < fee_amount then 'parcial'
    else 'pagado'
  end
  where id = target_fee_id;
end;
$$;

create or replace function public.trg_recompute_fee_after_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recompute_referee_fee_status(old.fee_id);
    return old;
  else
    perform public.recompute_referee_fee_status(new.fee_id);
    return new;
  end if;
end;
$$;

create trigger referee_payments_recompute
  after insert or delete on public.referee_payments
  for each row execute function public.trg_recompute_fee_after_payment();

create or replace function public.trg_recompute_fee_after_amount_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.amount is distinct from old.amount then
    perform public.recompute_referee_fee_status(new.id);
  end if;
  return new;
end;
$$;

create trigger referee_fees_recompute_on_amount_change
  after update of amount on public.referee_fees
  for each row execute function public.trg_recompute_fee_after_amount_change();

-- RPC: crear o corregir el importe de arbitraje de un equipo en un partido.
-- SECURITY DEFINER porque valida dos cosas que una policy de INSERT/UPDATE
-- normal no puede expresar con claridad: que el equipo de verdad juega ese
-- partido, y el upsert por (match_id, team_registration_id).
create or replace function public.upsert_referee_fee(
  target_match_id uuid,
  target_team_registration_id uuid,
  new_amount numeric,
  new_notes text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  home_id uuid;
  away_id uuid;
  tournament uuid;
begin
  select home_registration_id, away_registration_id, tournament_id
    into home_id, away_id, tournament
  from public.matches
  where id = target_match_id;

  if tournament is null then
    raise exception 'El partido no existe.';
  end if;

  if not public.is_tournament_owner_or_manager(tournament) then
    raise exception 'No tienes permiso para configurar el arbitraje de este partido.';
  end if;

  if target_team_registration_id <> home_id and target_team_registration_id <> away_id then
    raise exception 'El equipo seleccionado no juega este partido.';
  end if;

  insert into public.referee_fees (match_id, team_registration_id, amount, notes)
  values (target_match_id, target_team_registration_id, new_amount, new_notes)
  on conflict (match_id, team_registration_id)
  do update set amount = excluded.amount, notes = excluded.notes;
end;
$$;

-- RPC: marcar/quitar la exención de un equipo para un partido.
create or replace function public.set_referee_fee_exempt(
  target_fee_id uuid,
  is_exempt boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  owning_tournament uuid;
begin
  select m.tournament_id into owning_tournament
  from public.referee_fees f
  join public.matches m on m.id = f.match_id
  where f.id = target_fee_id;

  if owning_tournament is null then
    raise exception 'El arbitraje no existe.';
  end if;

  if not public.is_tournament_owner_or_manager(owning_tournament) then
    raise exception 'No tienes permiso para modificar este arbitraje.';
  end if;

  if is_exempt then
    update public.referee_fees set status = 'exento' where id = target_fee_id;
  else
    perform public.recompute_referee_fee_status(target_fee_id);
  end if;
end;
$$;

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.referee_fees enable row level security;
alter table public.referee_payments enable row level security;

create policy "referee_fees_select_tournament_members"
  on public.referee_fees for select
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_tournament_member(m.tournament_id)
    )
  );

create policy "referee_payments_select_tournament_members"
  on public.referee_payments for select
  using (
    exists (
      select 1 from public.referee_fees f
      join public.matches m on m.id = f.match_id
      where f.id = fee_id and public.is_tournament_member(m.tournament_id)
    )
  );

-- Solo owner/manager insertan o borran un pago — nunca el árbitro asignado
-- (es quien recibe el dinero, mismo criterio que un capitán nunca se
-- autoconfirma el pago de inscripción). Sin UPDATE: corregir es borrar e
-- insertar de nuevo, igual que match_goals/match_cards.
create policy "referee_payments_insert_org_manager"
  on public.referee_payments for insert
  with check (
    exists (
      select 1 from public.referee_fees f
      join public.matches m on m.id = f.match_id
      where f.id = fee_id and public.is_tournament_owner_or_manager(m.tournament_id)
    )
  );

create policy "referee_payments_delete_org_manager"
  on public.referee_payments for delete
  using (
    exists (
      select 1 from public.referee_fees f
      join public.matches m on m.id = f.match_id
      where f.id = fee_id and public.is_tournament_owner_or_manager(m.tournament_id)
    )
  );

grant select on public.referee_fees to authenticated;
grant select, insert, delete on public.referee_payments to authenticated;

grant execute on function public.upsert_referee_fee(uuid, uuid, numeric, text) to authenticated;
grant execute on function public.set_referee_fee_exempt(uuid, boolean) to authenticated;
