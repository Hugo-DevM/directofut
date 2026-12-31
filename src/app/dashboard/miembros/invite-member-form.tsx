"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

import { inviteMember } from "./actions";

export function InviteMemberForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const boundAction = inviteMember.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <FormField name="email" label="Correo de la persona" type="email" />

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
          Rol
        </span>
        <select
          name="role"
          required
          defaultValue="manager"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          <option value="manager">Gestor</option>
          <option value="referee">Árbitro</option>
        </select>
      </label>

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Invitando..." : "Invitar"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
      {state?.inviteUrl ? (
        <p className="text-sm font-semibold text-grass">
          Comparte este enlace: <code>{state.inviteUrl}</code>
        </p>
      ) : null}
    </form>
  );
}
