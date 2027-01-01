"use client";

import { useActionState, useState } from "react";

import { NumberStepper, TextField } from "@/components/panel/fields";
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
  const [number, setNumber] = useState(1);

  return (
    <form action={formAction} className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <input type="hidden" name="number" value={number} />
      <NumberStepper label="Número de jornada" value={number} onChange={setNumber} min={1} max={200} />
      <TextField name="name" label="Nombre" />

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Creando..." : "Crear jornada"}
      </button>

      {state?.error ? (
        <p role="alert" className="font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
