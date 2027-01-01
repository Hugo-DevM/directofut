-- Rediseño del panel del capitán (directofut-capitan/): el número de
-- camiseta y la posición son propiedades de la membresía de un jugador en
-- UN equipo, no del jugador en sí — así el índice único de número por
-- equipo puede vivir en una sola tabla. Se mueven de players a
-- team_members. Ver docs/04-BASE-DATOS.md y HANDOFF-panel.md ("Panel del
-- capitán").
--
-- Posición: antes texto libre, ahora 4 valores fijos. Se revisaron los
-- datos reales antes de migrar: el único valor no nulo guardado era
-- "Portero", que calza exacto con una de las 4 opciones — sin necesidad de
-- mapeo ambiguo. Cualquier otro valor (no debería haber ninguno) se vuelve
-- nulo en vez de romper la migración.
--
-- Índice único parcial de jersey_number por equipo entre activos: el
-- usuario confirmó que existe un duplicado real en datos de producción
-- ("Pepenios FC", número 1 en dos jugadores) y pidió explícitamente no
-- tocarlo — lo corrige él mismo desde la nueva pantalla de Jugadores. El
-- índice único queda pendiente para una migración de seguimiento una vez
-- resuelto (ver project/NEXT-STEPS.md y docs/11-DEUDA-TECNICA.md).

alter table public.team_members
  add column jersey_number integer,
  add column position text check (position in ('Portero', 'Defensa', 'Medio', 'Delantero'));

update public.team_members tm
set
  jersey_number = p.jersey_number,
  position = case when p.position in ('Portero', 'Defensa', 'Medio', 'Delantero') then p.position else null end
from public.players p
where p.id = tm.player_id;

alter table public.players
  drop column jersey_number,
  drop column position;

-- El capitán puede volver a solicitar una inscripción rechazada o retirada
-- sin crear una fila nueva (unique(team_id, tournament_id) lo impide) — el
-- propio diseño de EquipoTorneos.dc.html asume esto con su botón "Volver a
-- solicitar". Se reutiliza la misma fila con un update a 'pendiente'; la
-- limpieza de reviewed_at/reviewed_by/notes la hace la Server Action, esta
-- policy solo autoriza la transición de estado.
create policy "registrations_captain_resend"
  on public.team_tournament_registrations for update
  using (
    status in ('rechazada', 'cancelada')
    and public.is_team_captain(team_id)
  )
  with check (
    status = 'pendiente'
    and public.is_team_captain(team_id)
  );

-- El capitán no es miembro de la organización, así que sin estas dos
-- policies no podría ver el arbitraje pendiente de su propio equipo (la
-- pantalla EquipoResumen lo muestra). Acceso de solo lectura, acotado a las
-- filas de sus propias inscripciones — nunca a las de otro equipo.
create policy "referee_fees_select_captain_own_team"
  on public.referee_fees for select
  using (
    exists (
      select 1 from public.team_tournament_registrations r
      where r.id = team_registration_id and public.is_team_captain(r.team_id)
    )
  );

create policy "referee_payments_select_captain_own_team"
  on public.referee_payments for select
  using (
    exists (
      select 1 from public.referee_fees f
      join public.team_tournament_registrations r on r.id = f.team_registration_id
      where f.id = fee_id and public.is_team_captain(r.team_id)
    )
  );
