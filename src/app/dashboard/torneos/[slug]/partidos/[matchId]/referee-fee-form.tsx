"use client";

import { useActionState } from "react";

import { upsertRefereeFee } from "./actions";

export function RefereeFeeForm({
  matchId,
  slug,
  teamRegistrationId,
  defaultAmount,
  defaultNotes,
}: {
  matchId: string;
  slug: string;
  teamRegistrationId: string;
  defaultAmount?: number;
  defaultNotes?: string | null;
}) {
  const boundAction = upsertRefereeFee.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <input type="hidden" name="teamRegistrationId" value={teamRegistrationId} />

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Importe</span>
        <input
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          defaultValue={defaultAmount ?? ""}
          className="w-28 rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Notas</span>
        <input
          name="notes"
          type="text"
          defaultValue={defaultNotes ?? ""}
          className="rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium disabled:opacity-60"
      >
        {isPending ? "Guardando..." : "Guardar importe"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
