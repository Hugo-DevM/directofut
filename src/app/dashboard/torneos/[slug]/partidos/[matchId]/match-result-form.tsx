"use client";

import { useActionState, useState } from "react";

import { ScoreInput } from "@/components/panel/fields";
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
  const [home, setHome] = useState(homeScore ?? 0);
  const [away, setAway] = useState(awayScore ?? 0);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-6">
      <input type="hidden" name="homeScore" value={home} />
      <input type="hidden" name="awayScore" value={away} />

      <div className="flex flex-col gap-[7px]">
        <span className="text-base font-extrabold">{homeTeamLabel}</span>
        <ScoreInput value={home} onChange={setHome} teamLabel={homeTeamLabel} />
      </div>

      <span className="pb-3 font-bold text-zinc-400">—</span>

      <div className="flex flex-col gap-[7px]">
        <span className="text-base font-extrabold">{awayTeamLabel}</span>
        <ScoreInput value={away} onChange={setAway} teamLabel={awayTeamLabel} />
      </div>

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Guardando..." : "Guardar resultado"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
