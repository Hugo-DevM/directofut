"use client";

import { useActionState } from "react";

import { acceptInvitation } from "./actions";

export function AcceptInvitationButton({ token }: { token: string }) {
  const boundAction = acceptInvitation.bind(null, token);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-6 py-3 font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Aceptando..." : "Aceptar invitación"}
      </button>
      {state?.error ? (
        <p className="mt-2 text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
