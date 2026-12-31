-- RF-007: perfil público configurable de organización. Ver
-- docs/04-BASE-DATOS.md §4.3-duodecies.
--
-- No se necesita RLS nueva: `organizations_select_public` (anon, 0005) y
-- `organizations_update_owner_or_manager` (0001) ya cubren leer/escribir
-- cualquier columna de la tabla, RLS es por fila, no por columna.

alter table public.organizations
  add column description text,
  add column location text,
  add column contact_phone text,
  add column contact_email text,
  add column website_url text,
  add column logo_url text;
