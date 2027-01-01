"use client";

import { useActionState, useState } from "react";

import { DateField } from "@/components/panel/date-field";
import { SearchableSelect } from "@/components/panel/searchable-select";
import { TimeField } from "@/components/panel/time-field";
import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";

import { updateMatch } from "./actions";

type Option = { id: string; label: string };

function splitIso(iso: string | null) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

export function EditMatchForm({
  matchId,
  slug,
  fieldId,
  scheduledAt,
  refereeId,
  fieldOptions,
  refereeOptions,
}: {
  matchId: string;
  slug: string;
  fieldId: string | null;
  scheduledAt: string | null;
  refereeId: string | null;
  fieldOptions: Option[];
  refereeOptions: Option[];
}) {
  const boundAction = updateMatch.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const initial = splitIso(scheduledAt);

  const [field, setField] = useState(fieldId ?? "");
  const [referee, setReferee] = useState(refereeId ?? "");
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);

  return (
    <details className="mt-1">
      <summary className="cursor-pointer font-bold text-grass underline underline-offset-4">
        Editar fecha/cancha/árbitro
      </summary>
      <form action={formAction} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="fieldId" value={field} />
        <input type="hidden" name="refereeId" value={referee} />
        <input type="hidden" name="scheduledAt" value={date && time ? `${date}T${time}` : ""} />

        <DateField label="Fecha" value={date} onChange={setDate} />
        <TimeField label="Hora" value={time} onChange={setTime} />
        <SearchableSelect
          label="Cancha"
          value={field}
          onChange={setField}
          placeholder="Sin asignar"
          options={fieldOptions.map((o) => ({ value: o.id, label: o.label }))}
        />
        <SearchableSelect
          label="Árbitro"
          value={referee}
          onChange={setReferee}
          placeholder="Sin asignar"
          options={refereeOptions.map((o) => ({ value: o.id, label: o.label }))}
        />

        <div className="flex flex-col gap-[7px] sm:col-span-2 lg:col-span-4">
          <button type="submit" disabled={isPending} className={`self-start ${BUTTON_GHOST_SM}`}>
            {isPending ? "Guardando..." : "Guardar"}
          </button>
          {state?.error ? (
            <p role="alert" className="font-bold text-[#b42318]">
              {state.error}
            </p>
          ) : null}
        </div>
      </form>
    </details>
  );
}
