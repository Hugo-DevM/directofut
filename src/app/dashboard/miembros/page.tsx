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
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Miembros
        </h1>
        <ul className="mt-4 flex flex-col gap-2">
          {members?.map((member) => (
            <li
              key={member.id}
              className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-3"
            >
              <span>
                {(member.profiles as unknown as { full_name: string } | null)
                  ?.full_name ?? "Sin nombre"}{" "}
                — {roleLabel(member.role)}
              </span>
              {isOwner && member.role !== "owner" ? (
                <form action={removeMember.bind(null, member.id)}>
                  <button
                    type="submit"
                    className="text-sm text-red-600 underline"
                  >
                    Quitar
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {isOwner ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Invitar gestor o árbitro
          </h2>
          <InviteMemberForm organizationId={ownMembership.organization_id} />

          {invitations && invitations.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium text-[var(--foreground)]/70">
                Invitaciones pendientes
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {invitations.map((invitation) => (
                  <li
                    key={invitation.id}
                    className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-3 text-sm"
                  >
                    <span>
                      {invitation.email} — {roleLabel(invitation.role)}
                    </span>
                    <div className="flex items-center gap-3">
                      <code className="rounded bg-[var(--color-surface)] px-2 py-1 text-xs">
                        /invitaciones/{invitation.token}
                      </code>
                      <form
                        action={revokeInvitation.bind(null, invitation.id)}
                      >
                        <button type="submit" className="text-red-600 underline">
                          Revocar
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
