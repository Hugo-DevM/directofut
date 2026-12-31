-- Fase 3 (núcleo restante): historial básico de modificaciones de un partido
-- (RF-036). Ver docs/04-BASE-DATOS.md §4.3-octies.

create table public.match_history (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  changed_by uuid references public.profiles (id),
  changed_at timestamptz not null default now(),
  field_name text not null,
  old_value text,
  new_value text
);

create or replace function public.log_match_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.match_history (match_id, changed_by, field_name, old_value, new_value)
    values (new.id, auth.uid(), 'status', old.status, new.status);
  end if;

  if new.home_score is distinct from old.home_score then
    insert into public.match_history (match_id, changed_by, field_name, old_value, new_value)
    values (new.id, auth.uid(), 'home_score', old.home_score::text, new.home_score::text);
  end if;

  if new.away_score is distinct from old.away_score then
    insert into public.match_history (match_id, changed_by, field_name, old_value, new_value)
    values (new.id, auth.uid(), 'away_score', old.away_score::text, new.away_score::text);
  end if;

  if new.scheduled_at is distinct from old.scheduled_at then
    insert into public.match_history (match_id, changed_by, field_name, old_value, new_value)
    values (new.id, auth.uid(), 'scheduled_at', old.scheduled_at::text, new.scheduled_at::text);
  end if;

  if new.field_id is distinct from old.field_id then
    insert into public.match_history (match_id, changed_by, field_name, old_value, new_value)
    values (new.id, auth.uid(), 'field_id', old.field_id::text, new.field_id::text);
  end if;

  if new.referee_id is distinct from old.referee_id then
    insert into public.match_history (match_id, changed_by, field_name, old_value, new_value)
    values (new.id, auth.uid(), 'referee_id', old.referee_id::text, new.referee_id::text);
  end if;

  return new;
end;
$$;

create trigger matches_log_changes
  after update on public.matches
  for each row execute function public.log_match_changes();

alter table public.match_history enable row level security;

create policy "match_history_select_tournament_members"
  on public.match_history for select
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_tournament_member(m.tournament_id)
    )
  );

grant select on public.match_history to authenticated;
