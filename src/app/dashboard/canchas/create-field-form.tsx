"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";
import { FIELD_TYPE_LABELS } from "@/lib/scheduling/labels";
import { FIELD_TYPE_OPTIONS } from "@/lib/validations/scheduling";

import { createField } from "./actions";

export function CreateFieldForm({ organizationId }: { organizationId: string }) {
  const boundAction = createField.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <FormField name="name" label="Nombre de la cancha" />

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
          Formato
        </span>
        <select
          name="fieldType"
          required
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          {FIELD_TYPE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {FIELD_TYPE_LABELS[option]}
            </option>
          ))}
        </select>
      </label>

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Agregando..." : "Agregar cancha"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
