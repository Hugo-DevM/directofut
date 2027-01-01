"use client";

import { useActionState, useState } from "react";

import { Segmented, TextField } from "@/components/panel/fields";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

import { inviteMember } from "./actions";

export function InviteMemberForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const boundAction = inviteMember.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [role, setRole] = useState<"manager" | "referee">("manager");

  return (
    <form action={formAction} className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <input type="hidden" name="role" value={role} />

      <div className="flex-1">
        <TextField name="email" label="Correo de la persona" type="email" required />
      </div>
      <Segmented
        label="Rol"
        options={[
          { value: "manager", label: "Gestor" },
          { value: "referee", label: "Árbitro" },
        ]}
        value={role}
        onChange={setRole}
      />

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Invitando..." : "Invitar"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
      {state?.inviteUrl ? (
        <p className="w-full font-bold text-grass">
          Comparte este enlace: <code>{state.inviteUrl}</code>
        </p>
      ) : null}
    </form>
  );
}
