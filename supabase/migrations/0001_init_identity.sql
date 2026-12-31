-- Identidad base: perfiles, organizaciones con roles owner/manager/referee,
-- invitaciones y equipos independientes con capitán propio.
-- Diseño documentado en docs/04-BASE-DATOS.md y docs/08-AUTENTICACION-SEGURIDAD.md.
-- Reemplaza la migración anterior (borrada el 2026-12-29) con el modelo de
-- identidad correcto: los equipos NO pertenecen a una organización, y existen
-- tres roles dentro de una organización, no dos.

create extension if not exists pgcrypto;

-- =============================================================================
-- Tablas
-- =============================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'manager', 'referee')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null,
  role text not null check (role in ('manager', 'referee')),
  token uuid not null unique default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  invited_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);

-- Equipos: entidad independiente, administrada por su capitán, NO por una
-- organización. Se vincula a organizaciones más adelante (Fase 2) a través de
-- inscripciones a torneos, nunca por propiedad directa.
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  crest_url text,
  description text,
  captain_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Funciones auxiliares (SECURITY DEFINER, search_path fijo)
-- =============================================================================

create or replace function public.is_organization_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_organization_owner(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.role = 'owner'
  );
$$;

create or replace function public.is_organization_owner_or_manager(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.role in ('owner', 'manager')
  );
$$;

-- Evita la recursión de RLS que ocurriría si la policy de profiles
-- consultara organization_members y esa a su vez dependiera de profiles.
create or replace function public.shares_organization_with(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m1
    join public.organization_members m2 on m1.organization_id = m2.organization_id
    where m1.user_id = auth.uid() and m2.user_id = target_user_id
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

-- Única vía permitida para crear una organización: crea la fila y la
-- membresía de owner en una sola transacción (RF-003). El slug se genera
-- aquí a partir del nombre, para que el cliente nunca tenga que inventarlo
-- ni resolver colisiones.
create or replace function public.create_organization_with_owner(org_name text)
returns public.organizations
language plpgsql
security definer
set search_path = public
as $$
declare
  new_org public.organizations;
  base_slug text;
  candidate_slug text;
  attempt int := 0;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para crear una organización.';
  end if;

  base_slug := trim(both '-' from regexp_replace(lower(org_name), '[^a-z0-9]+', '-', 'g'));
  if base_slug = '' then
    base_slug := 'organizacion';
  end if;
  candidate_slug := base_slug;

  loop
    begin
      insert into public.organizations (name, slug, created_by)
      values (org_name, candidate_slug, auth.uid())
      returning * into new_org;
      exit;
    exception
      when unique_violation then
        attempt := attempt + 1;
        if attempt > 5 then
          raise exception 'No se pudo generar un identificador único para la organización.';
        end if;
        candidate_slug := base_slug || '-' || substr(gen_random_uuid()::text, 1, 4);
    end;
  end loop;

  insert into public.organization_members (organization_id, user_id, role)
  values (new_org.id, auth.uid(), 'owner');

  return new_org;
end;
$$;

-- Única vía permitida para que alguien entre a organization_members con rol
-- manager/referee: aceptar una invitación vigente dirigida a su correo.
create or replace function public.accept_organization_invitation(invitation_token uuid)
returns public.organization_members
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.organization_invitations;
  new_member public.organization_members;
  current_email text;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para aceptar una invitación.';
  end if;

  select * into inv
  from public.organization_invitations
  where token = invitation_token
  for update;

  if not found then
    raise exception 'La invitación no existe.';
  end if;

  if inv.status <> 'pending' then
    raise exception 'La invitación ya no está disponible.';
  end if;

  if inv.expires_at < now() then
    raise exception 'La invitación expiró.';
  end if;

  current_email := lower(coalesce(auth.jwt() ->> 'email', ''));

  if current_email = '' or current_email <> lower(inv.email) then
    raise exception 'Esta invitación es para otro correo.';
  end if;

  insert into public.organization_members (organization_id, user_id, role)
  values (inv.organization_id, auth.uid(), inv.role)
  returning * into new_member;

  update public.organization_invitations
  set status = 'accepted'
  where id = inv.id;

  return new_member;
exception
  when unique_violation then
    raise exception 'Ya perteneces a esta organización.';
end;
$$;

-- Cambiar rol o remover un miembro: operación sensible, solo el owner.
create or replace function public.update_member_role(member_id uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.organization_members;
begin
  select * into target from public.organization_members where id = member_id;

  if not found then
    raise exception 'La membresía no existe.';
  end if;

  if not public.is_organization_owner(target.organization_id) then
    raise exception 'Solo el dueño de la organización puede cambiar roles.';
  end if;

  if target.role = 'owner' then
    raise exception 'No se puede cambiar el rol del dueño por esta vía.';
  end if;

  if new_role not in ('manager', 'referee') then
    raise exception 'Rol inválido.';
  end if;

  update public.organization_members set role = new_role where id = member_id;
end;
$$;

create or replace function public.remove_organization_member(member_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.organization_members;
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

  delete from public.organization_members where id = member_id;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.teams enable row level security;

create policy "profiles_select_own_or_shared_org"
  on public.profiles for select
  using (id = auth.uid() or public.shares_organization_with(id));

create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "organizations_select_members"
  on public.organizations for select
  using (public.is_organization_member(id));

create policy "organizations_update_owner_or_manager"
  on public.organizations for update
  using (public.is_organization_owner_or_manager(id))
  with check (public.is_organization_owner_or_manager(id));

create policy "organization_members_select_members"
  on public.organization_members for select
  using (public.is_organization_member(organization_id));

create policy "organization_invitations_owner_select"
  on public.organization_invitations for select
  using (public.is_organization_owner(organization_id));

create policy "organization_invitations_owner_insert"
  on public.organization_invitations for insert
  with check (
    public.is_organization_owner(organization_id)
    and invited_by = auth.uid()
  );

create policy "organization_invitations_owner_update"
  on public.organization_invitations for update
  using (public.is_organization_owner(organization_id))
  with check (public.is_organization_owner(organization_id));

create policy "teams_select_own"
  on public.teams for select
  using (captain_id = auth.uid());

create policy "teams_insert_own"
  on public.teams for insert
  with check (captain_id = auth.uid());

create policy "teams_update_own"
  on public.teams for update
  using (captain_id = auth.uid())
  with check (captain_id = auth.uid());

create policy "teams_delete_own"
  on public.teams for delete
  using (captain_id = auth.uid());

-- =============================================================================
-- Privilegios (RLS solo filtra filas; hace falta el GRANT de la operación)
-- =============================================================================

grant usage on schema public to authenticated, anon;

grant select, update on public.profiles to authenticated;
grant select, update on public.organizations to authenticated;
grant select on public.organization_members to authenticated;
grant select, insert, update on public.organization_invitations to authenticated;
grant select, insert, update, delete on public.teams to authenticated;

grant execute on function public.is_organization_member(uuid) to authenticated;
grant execute on function public.is_organization_owner(uuid) to authenticated;
grant execute on function public.is_organization_owner_or_manager(uuid) to authenticated;
grant execute on function public.shares_organization_with(uuid) to authenticated;
grant execute on function public.create_organization_with_owner(text) to authenticated;
grant execute on function public.accept_organization_invitation(uuid) to authenticated;
grant execute on function public.update_member_role(uuid, text) to authenticated;
grant execute on function public.remove_organization_member(uuid) to authenticated;
