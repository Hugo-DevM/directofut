"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AcceptInvitationState = { error: string } | null;

export async function acceptInvitation(
  token: string,
): Promise<AcceptInvitationState> {
  const supabase = await createClient();

  const { error } = await supabase.rpc("accept_organization_invitation", {
    invitation_token: token,
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}
