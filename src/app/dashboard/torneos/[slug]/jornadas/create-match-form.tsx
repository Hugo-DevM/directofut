"use client";

import { useActionState, useState } from "react";

import { DateField } from "@/components/panel/date-field";
import { SearchableSelect } from "@/components/panel/searchable-select";
import { TimeField } from "@/components/panel/time-field";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

import { createMatch } from "./actions";

type Option = { id: string; label: string };

export function CreateMatchForm({
  tournamentId,
  slug,
  matchdayId,
  teamOptions,
  fieldOptions,
  refereeOptions,
}: {
  tournamentId: string;
  slug: string;
  matchdayId: string | null;
  teamOptions: Option[];
  fieldOptions: Option[];
  refereeOptions: Option[];
}) {
  const boundAction = createMatch.bind(null, tournamentId, slug, matchdayId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  const [home, setHome] = useState("");
  const [away, setAway] = useState("");
  const [field, setField] = useState("");
  const [referee, setReferee] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  return (
    <form
      action={formAction}
      className="grid gap-3 rounded-2xl border-2 border-dashed border-zinc-300 p-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <input type="hidden" name="homeRegistrationId" value={home} />
      <input type="hidden" name="awayRegistrationId" value={away} />
      <input type="hidden" name="fieldId" value={field} />
      <input type="hidden" name="refereeId" value={referee} />
      <input type="hidden" name="scheduledAt" value={date && time ? `${date}T${time}` : ""} />

      <SearchableSelect label="Local" value={home} onChange={setHome} options={teamOptions.map((o) => ({ value: o.id, label: o.label }))} />
      <SearchableSelect label="Visitante" value={away} onChange={setAway} options={teamOptions.map((o) => ({ value: o.id, label: o.label }))} />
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

      <div className="flex flex-col justify-end gap-[7px] sm:col-span-2 lg:col-span-3">
        <button type="submit" disabled={isPending} className={`self-start ${BUTTON_PRIMARY}`}>
          {isPending ? "Creando..." : "Agregar partido"}
        </button>
        {state?.error ? (
          <p role="alert" className="font-bold text-[#b42318]">
            {state.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
