"use client";

import { useActionState, useState } from "react";

import { MoneyField, TextField } from "@/components/panel/fields";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

import { confirmRegistrationPayment } from "./actions";

export function ConfirmPaymentForm({
  registrationId,
  slug,
  defaultAmount,
}: {
  registrationId: string;
  slug: string;
  defaultAmount?: number;
}) {
  const boundAction = confirmRegistrationPayment.bind(null, registrationId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [amount, setAmount] = useState(defaultAmount?.toString() ?? "");

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 border-t border-zinc-200 pt-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <input type="hidden" name="amount" value={amount} />
      <div className="w-full sm:w-40">
        <MoneyField label="Monto pagado" value={amount} onChange={setAmount} />
      </div>
      <div className="w-full sm:w-48">
        <TextField name="method" label="Método" />
      </div>
      <div className="w-full sm:w-48">
        <TextField name="reference" label="Referencia" />
      </div>

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Confirmando..." : "Confirmar pago"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
