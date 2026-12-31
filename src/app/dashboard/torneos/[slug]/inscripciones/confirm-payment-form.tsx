"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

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
  const boundAction = confirmRegistrationPayment.bind(
    null,
    registrationId,
    slug,
  );
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 border-t border-black/10 pt-3 sm:flex-row sm:items-end sm:flex-wrap"
    >
      <FormField
        name="amount"
        label="Monto pagado"
        type="number"
        defaultValue={defaultAmount?.toString()}
      />
      <FormField name="method" label="Método" required={false} />
      <FormField name="reference" label="Referencia" required={false} />

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-4 py-1.5 text-sm font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Confirmando..." : "Confirmar pago"}
      </button>

      {state?.error ? (
        <p className="text-xs text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
