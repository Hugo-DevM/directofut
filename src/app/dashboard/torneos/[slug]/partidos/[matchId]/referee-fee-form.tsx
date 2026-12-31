"use client";

import { useActionState } from "react";

import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";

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
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Importe</span>
        <input
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          defaultValue={defaultAmount ?? ""}
          className="w-28 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Notas</span>
        <input
          name="notes"
          type="text"
          defaultValue={defaultNotes ?? ""}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={BUTTON_GHOST_SM}
      >
        {isPending ? "Guardando..." : "Guardar importe"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
