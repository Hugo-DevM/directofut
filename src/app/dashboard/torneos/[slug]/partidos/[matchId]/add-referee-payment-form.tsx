"use client";

import { useActionState } from "react";

import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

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
      className="flex flex-col gap-3 rounded-2xl border border-dashed border-zinc-300 p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <input type="hidden" name="feeId" value={feeId} />

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Monto pagado</span>
        <input
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          className="w-28 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Método</span>
        <input
          name="method"
          type="text"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Referencia</span>
        <input
          name="reference"
          type="text"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={BUTTON_PRIMARY}
      >
        {isPending ? "Registrando..." : "Registrar pago"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
