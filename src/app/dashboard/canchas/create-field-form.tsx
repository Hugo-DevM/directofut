"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

import { createField } from "./actions";

export function CreateFieldForm({ venueId }: { venueId: string }) {
  const boundAction = createField.bind(null, venueId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form action={formAction} className="flex items-end gap-3">
      <FormField name="name" label="Nombre de la cancha" />

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium disabled:opacity-60"
      >
        {isPending ? "Agregando..." : "Agregar cancha"}
      </button>

      {state?.error ? (
        <p className="text-xs text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
