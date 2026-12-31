-- Fase 3: tarjetas (amarilla/roja) por partido. Ver docs/04-BASE-DATOS.md
-- §4.3-novies y docs/09-DECISIONES-TECNICAS.md D-041.
--
-- Mismo patrón que match_goals (0008_match_results.sql): captura la
-- restringen can_manage_match_result (owner/manager de la organización, o el
-- árbitro asignado a ESE partido específico). Alcance acotado a petición del
-- usuario: no cuentan para el desempate de la tabla de posiciones y no se
-- exponen en el directorio público — solo captura/consulta en el dashboard.

create table public.match_cards (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  team_registration_id uuid not null references public.team_tournament_registrations (id),
  player_id uuid references public.players (id),
  card_type text not null check (card_type in ('amarilla', 'roja')),
  minute integer,
  created_at timestamptz not null default now()
);

alter table public.match_cards enable row level security;

create policy "match_cards_select_tournament_members"
  on public.match_cards for select
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_id and public.is_tournament_member(m.tournament_id)
    )
  );

create policy "match_cards_insert_managers_and_referee"
  on public.match_cards for insert
  with check (public.can_manage_match_result(match_id));

create policy "match_cards_delete_managers_and_referee"
  on public.match_cards for delete
  using (public.can_manage_match_result(match_id));

grant select, insert, delete on public.match_cards to authenticated;
