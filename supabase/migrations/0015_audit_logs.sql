-- Fase 4: auditoría (RF-009, RNF-010). Ver docs/04-BASE-DATOS.md §4.3-undecies
-- y docs/09-DECISIONES-TECNICAS.md D-043.
--
-- RNF-010 pide auditar "resultados, pagos, roles, calendario y suscripción".
-- Resultados y calendario ya quedan cubiertos por match_history (RF-036,
-- 0011_match_history.sql) — no se duplican aquí. Suscripción no existe
-- todavía (no hay nada que auditar). Lo nuevo en esta migración es "roles"
-- (solo remoción de miembros, que es la única operación de roles que existe
-- hoy — no hay todavía una función para *cambiar* el rol de un miembro ya
-- aceptado, ver RF-006) y "pagos" (confirmación de pago de inscripción y de
-- arbitraje).
--
-- La remoción de un miembro se audita insertando directo dentro de
-- remove_organization_member, NO con un trigger genérico AFTER DELETE en
-- organization_members: ese trigger también se dispararía cuando se borra
-- una organización completa (on delete cascade, como hacen todas las
-- limpiezas de prueba), insertando una fila de auditoría a mitad de un
-- borrado en cascada que referencia una organización que está a punto de
-- dejar de existir en la misma transacción — viola la llave foránea y
-- revierte el borrado completo. Los pagos sí usan un trigger AFTER INSERT
-- normal porque un pago nunca se crea por cascada, solo por una inserción
-- explícita.

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_id uuid references public.profiles (id),
  action text not null,
  target_table text not null,
  target_id uuid,
  summary text not null,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;

-- Solo el owner ve la auditoría — mismo criterio que facturación/membresías
-- en §5.12-bis: datos sensibles de la organización, no de manager/referee.
create policy "audit_logs_select_owner"
  on public.audit_logs for select
  using (public.is_organization_owner(organization_id));

grant select on public.audit_logs to authenticated;

-- =============================================================================
-- Roles: remoción de miembro (redefine la función de 0001_init_identity.sql)
-- =============================================================================

create or replace function public.remove_organization_member(member_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.organization_members;
  member_name text;
begin
  select * into target from public.organization_members where id = member_id;

  if not found then
    raise exception 'La membresía no existe.';
  end if;

  if not public.is_organization_owner(target.organization_id) then
    raise exception 'Solo el dueño de la organización puede remover miembros.';
  end if;

  if target.role = 'owner' then
    raise exception 'El dueño no puede removerse a sí mismo por esta vía.';
  end if;

  select full_name into member_name from public.profiles where id = target.user_id;

  delete from public.organization_members where id = member_id;

  insert into public.audit_logs (organization_id, actor_id, action, target_table, target_id, summary)
  values (
    target.organization_id,
    auth.uid(),
    'member_removed',
    'organization_members',
    target.id,
    format('Se removió a %s (%s) de la organización.', coalesce(member_name, 'usuario sin nombre'), target.role)
  );
end;
$$;

-- =============================================================================
-- Pagos: inscripción y arbitraje
-- =============================================================================

create or replace function public.log_registration_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  org_id uuid;
  team_name text;
  tournament_name text;
begin
  select t.organization_id, tm.name, t.name
    into org_id, team_name, tournament_name
  from public.team_tournament_registrations r
  join public.teams tm on tm.id = r.team_id
  join public.tournaments t on t.id = r.tournament_id
  where r.id = new.registration_id;

  insert into public.audit_logs (organization_id, actor_id, action, target_table, target_id, summary)
  values (
    org_id,
    new.confirmed_by,
    'registration_payment_confirmed',
    'registration_payments',
    new.id,
    format('Se confirmó un pago de inscripción de $%s para %s en %s.', new.amount, team_name, tournament_name)
  );

  return new;
end;
$$;

create trigger registration_payments_log
  after insert on public.registration_payments
  for each row execute function public.log_registration_payment();

create or replace function public.log_referee_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  org_id uuid;
  team_name text;
  tournament_name text;
begin
  select t.organization_id, tm.name, t.name
    into org_id, team_name, tournament_name
  from public.referee_fees f
  join public.matches m on m.id = f.match_id
  join public.tournaments t on t.id = m.tournament_id
  join public.team_tournament_registrations r on r.id = f.team_registration_id
  join public.teams tm on tm.id = r.team_id
  where f.id = new.fee_id;

  insert into public.audit_logs (organization_id, actor_id, action, target_table, target_id, summary)
  values (
    org_id,
    new.confirmed_by,
    'referee_payment_confirmed',
    'referee_payments',
    new.id,
    format('Se confirmó un pago de arbitraje de $%s para %s en %s.', new.amount, team_name, tournament_name)
  );

  return new;
end;
$$;

create trigger referee_payments_log
  after insert on public.referee_payments
  for each row execute function public.log_referee_payment();
