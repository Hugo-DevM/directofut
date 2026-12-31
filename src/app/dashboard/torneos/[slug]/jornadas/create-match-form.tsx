"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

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
      className="flex flex-col gap-3 rounded-lg border border-dashed border-black/15 p-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Local</span>
        <select
          name="homeRegistrationId"
          required
          className="rounded-lg border border-black/15 px-3 py-2"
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
        <span className="text-[var(--foreground)]/80">Visitante</span>
        <select
          name="awayRegistrationId"
          required
          className="rounded-lg border border-black/15 px-3 py-2"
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
        <span className="text-[var(--foreground)]/80">Cancha</span>
        <select
          name="fieldId"
          className="rounded-lg border border-black/15 px-3 py-2"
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
        <span className="text-[var(--foreground)]/80">Árbitro</span>
        <select
          name="refereeId"
          className="rounded-lg border border-black/15 px-3 py-2"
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
        className="rounded-full bg-[var(--color-amber)] px-5 py-2 text-sm font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Creando..." : "Agregar partido"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
