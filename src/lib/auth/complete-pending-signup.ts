import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Si el proyecto Supabase exige confirmar el correo, signUp() no entrega
 * sesión de inmediato, así que la organización/equipo elegidos en el
 * formulario de registro quedan en user_metadata como "pendientes" y se
 * crean aquí la primera vez que el usuario ya autenticado pasa por este
 * helper (tras confirmar su correo e iniciar sesión).
 */
export async function completePendingSignup(
  supabase: SupabaseClient,
  user: User,
): Promise<"/dashboard" | "/mi-equipo" | null> {
  const pendingOrganizationName = user.user_metadata?.pending_organization_name as
    | string
    | undefined;
  const pendingTeamName = user.user_metadata?.pending_team_name as
    | string
    | undefined;

  if (pendingOrganizationName) {
    const { data: existingMembership } = await supabase
      .from("organization_members")
      .select("id")
      .limit(1)
      .maybeSingle();

    if (!existingMembership) {
      await supabase.rpc("create_organization_with_owner", {
        org_name: pendingOrganizationName,
      });
    }

    await supabase.auth.updateUser({
      data: { pending_organization_name: null },
    });

    return "/dashboard";
  }

  if (pendingTeamName) {
    const { data: existingTeam } = await supabase
      .from("teams")
      .select("id")
      .eq("captain_id", user.id)
      .limit(1)
      .maybeSingle();

    if (!existingTeam) {
      await supabase.from("teams").insert({
        name: pendingTeamName,
        captain_id: user.id,
      });
    }

    await supabase.auth.updateUser({ data: { pending_team_name: null } });

    return "/mi-equipo";
  }

  return null;
}
