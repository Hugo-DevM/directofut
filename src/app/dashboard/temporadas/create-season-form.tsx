"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

import { createSeason } from "./actions";

export function CreateSeasonForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const boundAction = createSeason.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <FormField name="name" label="Nombre de la temporada" />
      <FormField
        name="startsOn"
        label="Inicia"
        type="date"
        required={false}
      />
      <FormField name="endsOn" label="Termina" type="date" required={false} />

      <button
        type="submit"
        disabled={isPending}
        className={BUTTON_PRIMARY}
      >
        {isPending ? "Creando..." : "Crear temporada"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
