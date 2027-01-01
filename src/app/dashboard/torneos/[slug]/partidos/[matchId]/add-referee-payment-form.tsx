"use client";

import { useActionState, useState } from "react";

import { MoneyField, TextField } from "@/components/panel/fields";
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
  const [amount, setAmount] = useState("");

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-zinc-300 p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <input type="hidden" name="feeId" value={feeId} />
      <input type="hidden" name="amount" value={amount} />

      <div className="w-32">
        <MoneyField label="Monto pagado" value={amount} onChange={setAmount} />
      </div>
      <TextField name="method" label="Método" />
      <TextField name="reference" label="Referencia" />

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Registrando..." : "Registrar pago"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
