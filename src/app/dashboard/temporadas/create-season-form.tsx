"use client";

import { useActionState, useState } from "react";

import { TextField } from "@/components/panel/fields";
import { DateRangeField, type DateRange } from "@/components/panel/date-range-field";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

import { createSeason } from "./actions";

export function CreateSeasonForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const boundAction = createSeason.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [dates, setDates] = useState<DateRange>({ start: "", end: "" });

  return (
    <form action={formAction} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:flex-wrap">
      <input type="hidden" name="startsOn" value={dates.start} />
      <input type="hidden" name="endsOn" value={dates.end} />

      <div className="flex-1">
        <TextField name="name" label="Nombre de la temporada" required />
      </div>
      <div className="flex-1">
        <DateRangeField label="Fechas" value={dates} onChange={setDates} />
      </div>

      <button type="submit" disabled={isPending} className={BUTTON_PRIMARY}>
        {isPending ? "Creando..." : "Crear temporada"}
      </button>

      {state?.error ? (
        <p role="alert" className="w-full font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
