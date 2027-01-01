"use client";

import { useActionState, useState } from "react";

import { Chips, MoneyField, NumberStepper, Segmented, Switch, TextareaField, TextField } from "@/components/panel/fields";
import { DateRangeField, type DateRange } from "@/components/panel/date-range-field";
import { SearchableSelect } from "@/components/panel/searchable-select";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";
import { LEVEL_LABELS, SEX_LABELS } from "@/lib/tournaments/labels";
import { LEVEL_OPTIONS, SEX_OPTIONS } from "@/lib/validations/tournament";

import type { TournamentFormState } from "./actions";

const FORMAT_CHOICES = [
  { value: "round_robin_1", label: "Una vuelta" },
  { value: "round_robin_2", label: "Dos vueltas" },
  { value: "knockout", label: "Eliminación" },
] as const;

type TournamentDefaults = {
  name?: string;
  seasonId?: string;
  description?: string;
  location?: string;
  startsOn?: string;
  endsOn?: string;
  minTeams?: number;
  maxTeams?: number;
  format?: string;
  pointsWin?: number;
  pointsDraw?: number;
  pointsLoss?: number;
  sex?: string;
  level?: string[];
  ageMin?: number;
  ageMax?: number;
  additionalRules?: string;
  registrationFee?: number;
  registrationInstructions?: string;
  useHeadToHeadTiebreaker?: boolean;
};

export function TournamentForm({
  action,
  seasons,
  defaults,
  submitLabel,
}: {
  action: (
    state: TournamentFormState,
    formData: FormData,
  ) => Promise<TournamentFormState> | TournamentFormState;
  seasons: { id: string; name: string }[];
  defaults?: TournamentDefaults;
  submitLabel: string;
}) {
  const [state, formAction, isPending] = useActionState(action, null);

  const [seasonId, setSeasonId] = useState(defaults?.seasonId ?? "");
  const [dates, setDates] = useState<DateRange>({
    start: defaults?.startsOn ?? "",
    end: defaults?.endsOn ?? "",
  });
  const [format, setFormat] = useState(defaults?.format ?? "round_robin_1");
  const [pointsWin, setPointsWin] = useState(defaults?.pointsWin ?? 3);
  const [pointsDraw, setPointsDraw] = useState(defaults?.pointsDraw ?? 1);
  const [pointsLoss, setPointsLoss] = useState(defaults?.pointsLoss ?? 0);
  const [tiebreaker, setTiebreaker] = useState(defaults?.useHeadToHeadTiebreaker ?? false);
  const [sex, setSex] = useState(defaults?.sex ?? "varonil");
  const [level, setLevel] = useState<string[]>(defaults?.level ?? []);
  const [fee, setFee] = useState(defaults?.registrationFee?.toString() ?? "");

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="seasonId" value={seasonId} />
      <input type="hidden" name="startsOn" value={dates.start} />
      <input type="hidden" name="endsOn" value={dates.end} />
      <input type="hidden" name="format" value={format} />
      <input type="hidden" name="sex" value={sex} />
      {level.map((l) => (
        <input key={l} type="hidden" name="level" value={l} />
      ))}
      {tiebreaker ? <input type="hidden" name="useHeadToHeadTiebreaker" value="on" /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Nombre del torneo" defaultValue={defaults?.name} required />
        <SearchableSelect
          label="Temporada"
          value={seasonId}
          onChange={setSeasonId}
          placeholder="Sin temporada"
          options={seasons.map((s) => ({ value: s.id, label: s.name }))}
        />
      </div>

      <TextareaField name="description" label="Descripción" defaultValue={defaults?.description} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="location" label="Ubicación" defaultValue={defaults?.location} />
        <DateRangeField label="Fechas del torneo" value={dates} onChange={setDates} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="minTeams"
          label="Mínimo de equipos"
          type="number"
          min={1}
          defaultValue={defaults?.minTeams?.toString()}
        />
        <TextField
          name="maxTeams"
          label="Máximo de equipos"
          type="number"
          min={1}
          defaultValue={defaults?.maxTeams?.toString()}
        />
      </div>

      <Segmented label="Formato" options={[...FORMAT_CHOICES]} value={format} onChange={setFormat} />

      <div className="grid gap-4 sm:grid-cols-3">
        <NumberStepper label="Puntos por victoria" value={pointsWin} onChange={setPointsWin} min={0} max={10} />
        <NumberStepper label="Puntos por empate" value={pointsDraw} onChange={setPointsDraw} min={0} max={10} />
        <NumberStepper label="Puntos por derrota" value={pointsLoss} onChange={setPointsLoss} min={0} max={10} />
      </div>
      <input type="hidden" name="pointsWin" value={pointsWin} />
      <input type="hidden" name="pointsDraw" value={pointsDraw} />
      <input type="hidden" name="pointsLoss" value={pointsLoss} />

      <Switch
        checked={tiebreaker}
        onChange={setTiebreaker}
        label="Desempate por enfrentamiento directo"
        hint="Antes del desempate final por nombre, si dos equipos quedan empatados en puntos."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Segmented
          label="Rama"
          options={SEX_OPTIONS.map((o) => ({ value: o, label: SEX_LABELS[o] }))}
          value={sex}
          onChange={setSex}
        />
        <Chips
          label="Nivel"
          options={LEVEL_OPTIONS.map((o) => ({ value: o, label: LEVEL_LABELS[o] }))}
          values={level}
          onToggle={(v) => setLevel((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]))}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="ageMin" label="Edad mínima" type="number" min={0} defaultValue={defaults?.ageMin?.toString()} />
        <TextField name="ageMax" label="Edad máxima" type="number" min={0} defaultValue={defaults?.ageMax?.toString()} />
      </div>

      <TextareaField
        name="additionalRules"
        label={'Reglas adicionales (peso, "sin refuerzos", restricciones ad-hoc...)'}
        defaultValue={defaults?.additionalRules}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyField label="Cuota de inscripción" value={fee} onChange={setFee} />
        <input type="hidden" name="registrationFee" value={fee} />
        <TextareaField
          name="registrationInstructions"
          label="Instrucciones de pago"
          rows={2}
          defaultValue={defaults?.registrationInstructions}
        />
      </div>

      {state?.error ? (
        <p role="alert" className="font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}

      <button type="submit" disabled={isPending} className={`self-start ${BUTTON_PRIMARY}`}>
        {isPending ? "Guardando..." : submitLabel}
      </button>
    </form>
  );
}
