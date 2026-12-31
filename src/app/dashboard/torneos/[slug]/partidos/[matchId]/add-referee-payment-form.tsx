"use client";

import { useActionState } from "react";

import { addRefereePayment } from "./actions";

export function AddRefereePaymentForm({
  matchId,
  slug,
  feeId,
}: {
  matchId: string;
  slug: string;
  feeId: string;
}) {
  const boundAction = addRefereePayment.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-lg border border-dashed border-black/15 p-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <input type="hidden" name="feeId" value={feeId} />

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Monto pagado</span>
        <input
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          className="w-28 rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Método</span>
        <input
          name="method"
          type="text"
          className="rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Referencia</span>
        <input
          name="reference"
          type="text"
          className="rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-4 py-2 text-sm font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Registrando..." : "Registrar pago"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
