"use client";

import { useTransition } from "react";

import { removeMatchCard } from "./actions";

export function RemoveCardButton({
  cardId,
  matchId,
  slug,
}: {
  cardId: string;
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
          void removeMatchCard(cardId, matchId, slug);
        })
      }
      className="text-xs text-red-600 underline disabled:opacity-60"
    >
      Quitar
    </button>
  );
}
