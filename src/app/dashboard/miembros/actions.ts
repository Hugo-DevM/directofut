"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { inviteMemberSchema } from "@/lib/validations/auth";

export type InviteMemberState = { error?: string; inviteUrl?: string } | null;

export async function inviteMember(
  organizationId: string,
  _prevState: InviteMemberState,
  formData: FormData,
): Promise<InviteMemberState> {
  const parsed = inviteMemberSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Debes iniciar sesión." };
  }

  // La RLS de organization_invitations exige ser owner de organizationId;
  // si quien llama no lo es, este insert falla, no solo se oculta el botón.
  const { data, error } = await supabase
    .from("organization_invitations")
    .insert({
      organization_id: organizationId,
      email: parsed.data.email,
      role: parsed.data.role,
      invited_by: user.id,
    })
    .select("token")
    .single();

  if (error) {
    return { error: "No se pudo crear la invitación." };
  }

  revalidatePath("/dashboard/miembros");

  return { inviteUrl: `/invitaciones/${data.token}` };
}

export async function revokeInvitation(invitationId: string) {
  const supabase = await createClient();

  await supabase
    .from("organization_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId);

  revalidatePath("/dashboard/miembros");
}

export async function removeMember(memberId: string) {
  const supabase = await createClient();

  await supabase.rpc("remove_organization_member", { member_id: memberId });

  revalidatePath("/dashboard/miembros");
}
