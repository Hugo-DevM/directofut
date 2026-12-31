-- La persona invitada todavía no es miembro de la organización, así que la
-- RLS de organization_invitations (solo owner) le bloquea ver los datos de
-- su propia invitación antes de aceptar. Esta función expone solo lo
-- necesario para la página de invitación, sin abrir SELECT general sobre
-- la tabla — el token funciona como credencial (es un uuid aleatorio).

create or replace function public.get_invitation_preview(invitation_token uuid)
returns table (
  organization_name text,
  invited_email text,
  invited_role text,
  invitation_status text
)
language sql
stable
security definer
set search_path = public
as $$
  select o.name, i.email, i.role, i.status
  from public.organization_invitations i
  join public.organizations o on o.id = i.organization_id
  where i.token = invitation_token;
$$;

grant execute on function public.get_invitation_preview(uuid) to anon, authenticated;
