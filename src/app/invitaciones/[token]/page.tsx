import Link from "next/link";

import { roleLabel } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

import { AcceptInvitationButton } from "./accept-invitation-button";

export const instant = false;

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createClient();

  const { data: invitationRows } = await supabase.rpc(
    "get_invitation_preview",
    { invitation_token: token },
  );
  const invitation = invitationRows?.[0] ?? null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!invitation) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <p>Esta invitación no existe o ya no está disponible.</p>
      </main>
    );
  }

  if (invitation.invitation_status !== "pending") {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <p>Esta invitación ya fue utilizada o revocada.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        Invitación a {invitation.organization_name}
      </h1>
      <p>
        Te invitaron como <strong>{roleLabel(invitation.invited_role)}</strong>{" "}
        con el correo {invitation.invited_email}.
      </p>

      {user ? (
        <AcceptInvitationButton token={token} />
      ) : (
        <p className="text-sm text-[var(--foreground)]/70">
          Inicia sesión o crea una cuenta con el correo{" "}
          {invitation.invited_email}{" "}
          para aceptar.{" "}
          <Link href="/login" className="underline">
            Iniciar sesión
          </Link>
        </p>
      )}
    </main>
  );
}
