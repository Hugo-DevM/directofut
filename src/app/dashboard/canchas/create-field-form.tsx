"use client";

import { useActionState, useState } from "react";

import { Segmented, TextField } from "@/components/panel/fields";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";
import { FIELD_TYPE_LABELS } from "@/lib/scheduling/labels";
import { FIELD_TYPE_OPTIONS } from "@/lib/validations/scheduling";

import { createField } from "./actions";

export function CreateFieldForm({ organizationId }: { organizationId: string }) {
  const boundAction = createField.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [fieldType, setFieldType] = useState<(typeof FIELD_TYPE_OPTIONS)[number]>("fut7");

  return (
    <form action={formAction} className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
      <input type="hidden" name="fieldType" value={fieldType} />

      <div className="flex-1">
        <TextField name="name" label="Nombre de la cancha" required />
      </div>
      <Segmented
        label="Formato"
        options={FIELD_TYPE_OPTIONS.map((o) => ({ value: o, label: FIELD_TYPE_LABELS[o] }))}
        value={fieldType}
        onChange={setFieldType}
      />

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Agregando..." : "Agregar cancha"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
