-- Simplificación a petición explícita del usuario: se elimina la capa
-- "instalación" (venues) — resultaba redundante con la ubicación del perfil
-- de organización (RF-007) cuando una organización solo opera en una
-- dirección. Las canchas ahora cuelgan directo de la organización, y cada
-- una indica su formato de juego (fut5/fut7/fut9/fut11). Ver
-- docs/04-BASE-DATOS.md §4.3-sexies (revisada) y
-- docs/09-DECISIONES-TECNICAS.md D-045. Revisa la decisión de negocio 4 de
-- docs/05-REGLAS-NEGOCIO.md §5.12 (confirmada el 2026-12-28, revisada hoy).

alter table public.fields
  add column organization_id uuid references public.organizations (id) on delete cascade,
  add column field_type text check (field_type in ('fut5', 'fut7', 'fut9', 'fut11'));

update public.fields f
set organization_id = v.organization_id
from public.venues v
where f.venue_id = v.id;

alter table public.fields
  alter column organization_id set not null;

drop policy "fields_select_members" on public.fields;
drop policy "fields_insert_owner_or_manager" on public.fields;
drop policy "fields_update_owner_or_manager" on public.fields;

alter table public.fields
  drop column venue_id;

create policy "fields_select_members"
  on public.fields for select
  using (public.is_organization_member(organization_id));

create policy "fields_insert_owner_or_manager"
  on public.fields for insert
  with check (public.is_organization_owner_or_manager(organization_id));

create policy "fields_update_owner_or_manager"
  on public.fields for update
  using (public.is_organization_owner_or_manager(organization_id))
  with check (public.is_organization_owner_or_manager(organization_id));

drop policy "venues_select_members" on public.venues;
drop policy "venues_insert_owner_or_manager" on public.venues;
drop policy "venues_update_owner_or_manager" on public.venues;
drop table public.venues;

drop function public.is_venue_member(uuid);
drop function public.is_venue_owner_or_manager(uuid);
