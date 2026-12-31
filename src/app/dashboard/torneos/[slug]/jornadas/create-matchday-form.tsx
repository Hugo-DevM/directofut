"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

import { createMatchday } from "./actions";

export function CreateMatchdayForm({
  tournamentId,
  slug,
}: {
  tournamentId: string;
  slug: string;
}) {
  const boundAction = createMatchday.bind(null, tournamentId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <FormField name="number" label="Número de jornada" type="number" />
      <FormField name="name" label="Nombre" required={false} />

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-6 py-2 font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Creando..." : "Crear jornada"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
