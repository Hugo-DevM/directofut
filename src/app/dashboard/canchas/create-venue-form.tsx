"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

import { createVenue } from "./actions";

export function CreateVenueForm({ organizationId }: { organizationId: string }) {
  const boundAction = createVenue.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <FormField name="name" label="Nombre de la instalación" />
      <FormField name="address" label="Dirección" required={false} />

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-[var(--color-amber)] px-6 py-2 font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Creando..." : "Crear instalación"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
