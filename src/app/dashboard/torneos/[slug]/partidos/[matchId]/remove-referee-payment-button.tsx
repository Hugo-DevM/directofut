"use client";

import { useTransition } from "react";

import { removeRefereePayment } from "./actions";

export function RemoveRefereePaymentButton({
  paymentId,
  matchId,
  slug,
}: {
  paymentId: string;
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
          void removeRefereePayment(paymentId, matchId, slug);
        })
      }
      className="text-xs text-red-600 underline disabled:opacity-60"
    >
      Quitar
    </button>
  );
}
