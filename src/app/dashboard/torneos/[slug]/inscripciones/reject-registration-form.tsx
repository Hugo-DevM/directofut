"use client";

import { useActionState, useState } from "react";

import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";
import { TextareaField } from "@/components/panel/fields";

import { rejectRegistration } from "./actions";

export function RejectRegistrationForm({
  registrationId,
  slug,
}: {
  registrationId: string;
  slug: string;
}) {
  const [open, setOpen] = useState(false);
  const boundAction = rejectRegistration.bind(null, registrationId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={BUTTON_GHOST_SM}>
        Rechazar
      </button>
    );
  }

  return (
    <form action={formAction} className="flex w-full flex-col gap-2.5">
      <TextareaField name="reason" label="Motivo (opcional)" rows={2} placeholder="¿Por qué no entra este equipo?" />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#b42318] px-4.5 text-base font-extrabold text-white hover:bg-[#8f1b12]"
        >
          {isPending ? "Rechazando..." : "Confirmar rechazo"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex min-h-11 items-center justify-center rounded-full px-4.5 text-base font-extrabold shadow-[inset_0_0_0_2px_#d4d4d8]"
        >
          Cancelar
        </button>
      </div>
      {state?.error ? <p className="font-bold text-[#b42318]">{state.error}</p> : null}
    </form>
  );
}
