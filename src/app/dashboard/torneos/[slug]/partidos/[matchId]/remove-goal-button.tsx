"use client";

import { useTransition } from "react";

import { removeMatchGoal } from "./actions";

export function RemoveGoalButton({
  goalId,
  matchId,
  slug,
}: {
  goalId: string;
  matchId: string;
  slug: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(() => {
          void removeMatchGoal(goalId, matchId, slug);
        })
      }
      className="text-xs font-semibold text-red-600 underline underline-offset-4 disabled:opacity-60"
    >
      Quitar
    </button>
  );
}
