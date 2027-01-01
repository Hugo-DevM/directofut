"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { Segmented, TextField } from "@/components/panel/fields";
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
  const [type, setType] = useState<(typeof FIELD_TYPE_OPTIONS)[number]>(
    (fieldType as (typeof FIELD_TYPE_OPTIONS)[number]) ?? "fut7",
  );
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
        className="font-bold text-grass underline underline-offset-4"
      >
        Editar
      </button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="fieldType" value={type} />

      <TextField name="name" label="Nombre" defaultValue={name} />
      <Segmented
        label="Formato"
        options={FIELD_TYPE_OPTIONS.map((o) => ({ value: o, label: FIELD_TYPE_LABELS[o] }))}
        value={type}
        onChange={setType}
      />

      <button type="submit" disabled={isPending} className={BUTTON_GHOST_SM}>
        {isPending ? "Guardando..." : "Guardar"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
