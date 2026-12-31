"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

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
        className={BUTTON_PRIMARY}
      >
        {isPending ? "Creando..." : "Crear jornada"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
