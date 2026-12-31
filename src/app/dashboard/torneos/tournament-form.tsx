"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";
import {
  FORMAT_LABELS,
  LEVEL_LABELS,
  SEX_LABELS,
} from "@/lib/tournaments/labels";
import {
  FORMAT_OPTIONS,
  LEVEL_OPTIONS,
  SEX_OPTIONS,
} from "@/lib/validations/tournament";

import type { TournamentFormState } from "./actions";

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
  const selectedLevels = new Set(defaults?.level ?? []);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          name="name"
          label="Nombre del torneo"
          defaultValue={defaults?.name}
        />

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Temporada</span>
          <select
            name="seasonId"
            defaultValue={defaults?.seasonId ?? ""}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
          >
            <option value="">Sin temporada</option>
            {seasons.map((season) => (
              <option key={season.id} value={season.id}>
                {season.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Descripción</span>
        <textarea
          name="description"
          defaultValue={defaults?.description}
          rows={3}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          name="location"
          label="Ubicación"
          required={false}
          defaultValue={defaults?.location}
        />
        <FormField
          name="startsOn"
          label="Inicia"
          type="date"
          required={false}
          defaultValue={defaults?.startsOn}
        />
        <FormField
          name="endsOn"
          label="Termina"
          type="date"
          required={false}
          defaultValue={defaults?.endsOn}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          name="minTeams"
          label="Mínimo de equipos"
          type="number"
          required={false}
          defaultValue={defaults?.minTeams?.toString()}
        />
        <FormField
          name="maxTeams"
          label="Máximo de equipos"
          type="number"
          required={false}
          defaultValue={defaults?.maxTeams?.toString()}
        />
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Formato</span>
          <select
            name="format"
            required
            defaultValue={defaults?.format ?? "round_robin_1"}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
          >
            {FORMAT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {FORMAT_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          name="pointsWin"
          label="Puntos por victoria"
          type="number"
          defaultValue={(defaults?.pointsWin ?? 3).toString()}
        />
        <FormField
          name="pointsDraw"
          label="Puntos por empate"
          type="number"
          defaultValue={(defaults?.pointsDraw ?? 1).toString()}
        />
        <FormField
          name="pointsLoss"
          label="Puntos por derrota"
          type="number"
          defaultValue={(defaults?.pointsLoss ?? 0).toString()}
        />
      </div>

      <label className="flex items-center gap-1.5 text-sm">
        <input
          type="checkbox"
          name="useHeadToHeadTiebreaker"
          defaultChecked={defaults?.useHeadToHeadTiebreaker ?? false}
        />
        Usar resultado entre equipos empatados como desempate (antes del
        desempate final por nombre)
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Sexo</span>
          <select
            name="sex"
            required
            defaultValue={defaults?.sex ?? ""}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
          >
            <option value="" disabled>
              Selecciona una opción
            </option>
            {SEX_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SEX_LABELS[option]}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-1 text-sm">
          <legend className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Nivel</legend>
          <div className="flex flex-wrap gap-3 pt-1">
            {LEVEL_OPTIONS.map((option) => (
              <label key={option} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  name="level"
                  value={option}
                  defaultChecked={selectedLevels.has(option)}
                />
                {LEVEL_LABELS[option]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          name="ageMin"
          label="Edad mínima"
          type="number"
          required={false}
          defaultValue={defaults?.ageMin?.toString()}
        />
        <FormField
          name="ageMax"
          label="Edad máxima"
          type="number"
          required={false}
          defaultValue={defaults?.ageMax?.toString()}
        />
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
          Reglas adicionales (peso, &quot;sin refuerzos&quot;, restricciones
          ad-hoc...)
        </span>
        <textarea
          name="additionalRules"
          defaultValue={defaults?.additionalRules}
          rows={3}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          name="registrationFee"
          label="Cuota de inscripción"
          type="number"
          required={false}
          defaultValue={defaults?.registrationFee?.toString()}
        />
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
            Instrucciones de pago
          </span>
          <textarea
            name="registrationInstructions"
            defaultValue={defaults?.registrationInstructions}
            rows={2}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
          />
        </label>
      </div>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className={`self-start ${BUTTON_PRIMARY}`}
      >
        {isPending ? "Guardando..." : submitLabel}
      </button>
    </form>
  );
}
