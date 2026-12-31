"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

import { addPlayer } from "./actions";

export function AddPlayerForm({ teamId }: { teamId: string }) {
  const boundAction = addPlayer.bind(null, teamId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 sm:flex-row sm:items-end sm:flex-wrap"
    >
      <FormField name="firstName" label="Nombre" />
      <FormField name="lastName" label="Apellidos" />
      <FormField
        name="jerseyNumber"
        label="Número"
        type="number"
        required={false}
      />
      <FormField name="position" label="Posición" required={false} />

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-6 py-2 font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Agregando..." : "Agregar jugador"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
