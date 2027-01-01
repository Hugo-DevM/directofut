import { Avatar } from "@/components/panel/crest";
import { PanelCard, PanelPageHeading } from "@/components/panel/layout";
import { StatusPill } from "@/components/panel/status-pill";
import { roleLabel } from "@/lib/auth/roles";
import { teamInitials } from "@/lib/panel/crest";
import { createClient } from "@/lib/supabase/server";

import { removeMember, revokeInvitation } from "./actions";
import { InviteMemberForm } from "./invite-member-form";

export const instant = false;

export default async function MiembrosPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: ownMembership } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", user!.id)
    .limit(1)
    .maybeSingle();

  if (!ownMembership) {
    return null;
  }

  const isOwner = ownMembership.role === "owner";

  const { data: members } = await supabase
    .from("organization_members")
    .select("id, role, profiles(full_name)")
    .eq("organization_id", ownMembership.organization_id);

  const { data: invitations } = isOwner
    ? await supabase
        .from("organization_invitations")
        .select("id, email, role, token")
        .eq("organization_id", ownMembership.organization_id)
        .eq("status", "pending")
    : { data: [] };

  return (
    <div className="flex flex-col gap-8">
      <PanelPageHeading title="Miembros" />

      <PanelCard className="p-0">
        <ul className="divide-y divide-zinc-200">
          {members?.map((member) => {
            const fullName =
              (member.profiles as unknown as { full_name: string } | null)?.full_name ?? "Sin nombre";
            return (
              <li key={member.id} className="flex items-center justify-between px-6 py-3">
                <span className="flex items-center gap-3 font-extrabold">
                  <Avatar initials={teamInitials(fullName)} />
                  {fullName}
                  <StatusPill>{roleLabel(member.role)}</StatusPill>
                </span>
                {isOwner && member.role !== "owner" ? (
                  <form action={removeMember.bind(null, member.id)}>
                    <button type="submit" className="font-bold text-[#b42318] underline underline-offset-4">
                      Quitar
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      </PanelCard>

      {isOwner ? (
        <PanelCard className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">
            Invitar gestor o árbitro
          </h2>
          <InviteMemberForm organizationId={ownMembership.organization_id} />

          {invitations && invitations.length > 0 ? (
            <div>
              <h3 className="font-bold text-zinc-600">Invitaciones pendientes</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {invitations.map((invitation) => (
                  <li
                    key={invitation.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-zinc-300 px-4 py-3"
                  >
                    <span>
                      {invitation.email} — {roleLabel(invitation.role)}
                    </span>
                    <div className="flex items-center gap-3">
                      <code className="rounded-lg bg-surface px-2 py-1 text-base">
                        /invitaciones/{invitation.token}
                      </code>
                      <form action={revokeInvitation.bind(null, invitation.id)}>
                        <button type="submit" className="font-bold text-[#b42318] underline underline-offset-4">
                          Revocar
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </PanelCard>
      ) : null}
    </div>
  );
}
