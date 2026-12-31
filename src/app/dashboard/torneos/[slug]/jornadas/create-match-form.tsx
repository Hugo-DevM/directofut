"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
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

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-2xl border border-dashed border-zinc-300 p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Local</span>
        <select
          name="homeRegistrationId"
          required
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          <option value="" disabled>
            Selecciona un equipo
          </option>
          {teamOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Visitante</span>
        <select
          name="awayRegistrationId"
          required
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          <option value="" disabled>
            Selecciona un equipo
          </option>
          {teamOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <FormField
        name="scheduledAt"
        label="Fecha y hora"
        type="datetime-local"
        required={false}
      />

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Cancha</span>
        <select
          name="fieldId"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          <option value="">Sin asignar</option>
          {fieldOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Árbitro</span>
        <select
          name="refereeId"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          <option value="">Sin asignar</option>
          {refereeOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={BUTTON_PRIMARY}
      >
        {isPending ? "Creando..." : "Agregar partido"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
