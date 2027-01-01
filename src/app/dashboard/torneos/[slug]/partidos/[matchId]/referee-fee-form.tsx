"use client";

import { useActionState, useState } from "react";

import { MoneyField, TextField } from "@/components/panel/fields";
import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";

import { upsertRefereeFee } from "./actions";

export function RefereeFeeForm({
  matchId,
  slug,
  teamRegistrationId,
  defaultAmount,
  defaultNotes,
}: {
  matchId: string;
  slug: string;
  teamRegistrationId: string;
  defaultAmount?: number;
  defaultNotes?: string | null;
}) {
  const boundAction = upsertRefereeFee.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [amount, setAmount] = useState(defaultAmount?.toString() ?? "");

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <input type="hidden" name="teamRegistrationId" value={teamRegistrationId} />
      <input type="hidden" name="amount" value={amount} />

      <div className="w-32">
        <MoneyField label="Importe" value={amount} onChange={setAmount} />
      </div>
      <TextField name="notes" label="Notas" defaultValue={defaultNotes ?? ""} />

      <button type="submit" disabled={isPending} className={BUTTON_GHOST_SM}>
        {isPending ? "Guardando..." : "Guardar importe"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
