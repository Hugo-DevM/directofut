"use client";

import { useActionState } from "react";

import { requestRegistration } from "./actions";

export function RequestRegistrationButton({
  teamId,
  tournamentId,
}: {
  teamId: string;
  tournamentId: string;
}) {
  const boundAction = requestRegistration.bind(null, teamId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-4 py-1.5 text-sm font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Enviando..." : "Solicitar inscripción"}
      </button>
      {state?.error ? (
        <p className="text-xs text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
