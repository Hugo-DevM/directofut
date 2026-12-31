-- Directorio público (módulo B): cualquier visitante sin sesión puede ver
-- torneos publicados y la identidad básica de la organización que los
-- publica. Ninguno de estos datos es sensible (nombre/fechas/cuota/reglas
-- de un torneo, nombre/slug de una organización) — es justo lo que una
-- liga quiere que se vea para atraer equipos.

create policy "tournaments_select_anon_published"
  on public.tournaments for select
  to anon
  using (status <> 'borrador');

create policy "organizations_select_public"
  on public.organizations for select
  to anon
  using (true);

grant select on public.tournaments to anon;
grant select on public.organizations to anon;
