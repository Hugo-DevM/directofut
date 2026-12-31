"use client";

import { useActionState } from "react";

import { submitMatchResult } from "./actions";

export function MatchResultForm({
  matchId,
  slug,
  homeTeamLabel,
  awayTeamLabel,
  homeScore,
  awayScore,
}: {
  matchId: string;
  slug: string;
  homeTeamLabel: string;
  awayTeamLabel: string;
  homeScore: number | null;
  awayScore: number | null;
}) {
  const boundAction = submitMatchResult.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">{homeTeamLabel}</span>
        <input
          name="homeScore"
          type="number"
          min={0}
          required
          defaultValue={homeScore ?? ""}
          className="w-20 rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <span className="pb-2 text-sm text-[var(--foreground)]/60">—</span>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">{awayTeamLabel}</span>
        <input
          name="awayScore"
          type="number"
          min={0}
          required
          defaultValue={awayScore ?? ""}
          className="w-20 rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-5 py-2 text-sm font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Guardando..." : "Guardar resultado"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
