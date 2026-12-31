"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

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
        <span className="text-[var(--foreground)]/80">Rol</span>
        <select
          name="role"
          required
          defaultValue="manager"
          className="rounded-lg border border-black/15 px-3 py-2"
        >
          <option value="manager">Gestor</option>
          <option value="referee">Árbitro</option>
        </select>
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-6 py-2 font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Invitando..." : "Invitar"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
      {state?.inviteUrl ? (
        <p className="text-sm text-[var(--color-grass)]">
          Comparte este enlace: <code>{state.inviteUrl}</code>
        </p>
      ) : null}
    </form>
  );
}
