"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";
import { FIELD_TYPE_LABELS } from "@/lib/scheduling/labels";
import { FIELD_TYPE_OPTIONS } from "@/lib/validations/scheduling";

import { updateField } from "./actions";

export function EditFieldForm({
  fieldId,
  name,
  fieldType,
}: {
  fieldId: string;
  name: string;
  fieldType: string | null;
}) {
  const boundAction = updateField.bind(null, fieldId);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [open, setOpen] = useState(false);
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !isPending && !state?.error) {
      setOpen(false);
    }
    wasPending.current = isPending;
  }, [isPending, state]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs font-semibold text-grass underline underline-offset-4"
      >
        Editar
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Nombre</span>
        <input
          name="name"
          type="text"
          defaultValue={name}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Formato</span>
        <select
          name="fieldType"
          defaultValue={fieldType ?? ""}
          required
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          <option value="" disabled>
            Selecciona...
          </option>
          {FIELD_TYPE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {FIELD_TYPE_LABELS[option]}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={BUTTON_GHOST_SM}
      >
        {isPending ? "Guardando..." : "Guardar"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
