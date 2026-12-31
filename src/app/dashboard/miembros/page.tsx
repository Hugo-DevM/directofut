import { PageHeading, Panel, Pill } from "@/components/dashboard/ui";
import { roleLabel } from "@/lib/auth/roles";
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
      <PageHeading title="Miembros" />

      <Panel className="p-0">
        <ul className="divide-y divide-zinc-100">
          {members?.map((member) => (
            <li
              key={member.id}
              className="flex items-center justify-between px-5 py-3"
            >
              <span className="flex items-center gap-2 font-semibold text-forest">
                {(member.profiles as unknown as { full_name: string } | null)
                  ?.full_name ?? "Sin nombre"}
                <Pill>{roleLabel(member.role)}</Pill>
              </span>
              {isOwner && member.role !== "owner" ? (
                <form action={removeMember.bind(null, member.id)}>
                  <button
                    type="submit"
                    className="text-sm font-semibold text-red-600 underline underline-offset-4"
                  >
                    Quitar
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>

      {isOwner ? (
        <Panel className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
            Invitar gestor o árbitro
          </h2>
          <InviteMemberForm organizationId={ownMembership.organization_id} />

          {invitations && invitations.length > 0 ? (
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                Invitaciones pendientes
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {invitations.map((invitation) => (
                  <li
                    key={invitation.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 px-4 py-3 text-sm"
                  >
                    <span>
                      {invitation.email} — {roleLabel(invitation.role)}
                    </span>
                    <div className="flex items-center gap-3">
                      <code className="rounded bg-surface px-2 py-1 text-xs">
                        /invitaciones/{invitation.token}
                      </code>
                      <form
                        action={revokeInvitation.bind(null, invitation.id)}
                      >
                        <button
                          type="submit"
                          className="font-semibold text-red-600 underline underline-offset-4"
                        >
                          Revocar
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      ) : null}
    </div>
  );
}
