"use client";

import { useActionState } from "react";

import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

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
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">{homeTeamLabel}</span>
        <input
          name="homeScore"
          type="number"
          min={0}
          required
          defaultValue={homeScore ?? ""}
          className="w-20 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <span className="pb-2 text-sm text-[var(--foreground)]/60">—</span>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">{awayTeamLabel}</span>
        <input
          name="awayScore"
          type="number"
          min={0}
          required
          defaultValue={awayScore ?? ""}
          className="w-20 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={BUTTON_PRIMARY}
      >
        {isPending ? "Guardando..." : "Guardar resultado"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
