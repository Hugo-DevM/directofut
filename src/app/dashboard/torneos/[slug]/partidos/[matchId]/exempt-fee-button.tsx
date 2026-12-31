"use client";

import { useTransition } from "react";

import { setRefereeFeeExempt } from "./actions";

export function ExemptFeeButton({
  feeId,
  matchId,
  slug,
  isExempt,
}: {
  feeId: string;
  matchId: string;
  slug: string;
  isExempt: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(() => {
          void setRefereeFeeExempt(feeId, matchId, slug, !isExempt);
        })
      }
      className="text-xs font-semibold text-grass underline underline-offset-4 disabled:opacity-60"
    >
      {isExempt ? "Quitar exención" : "Marcar exento"}
    </button>
  );
}
