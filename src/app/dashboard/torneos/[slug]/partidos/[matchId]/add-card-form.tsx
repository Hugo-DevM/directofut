"use client";

import { useActionState, useState } from "react";

import { addMatchCard } from "./actions";

type Option = { id: string; label: string };

export function AddCardForm({
  matchId,
  slug,
  teamOptions,
  playersByRegistration,
}: {
  matchId: string;
  slug: string;
  teamOptions: Option[];
  playersByRegistration: Record<string, Option[]>;
}) {
  const boundAction = addMatchCard.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [teamRegistrationId, setTeamRegistrationId] = useState(
    teamOptions[0]?.id ?? "",
  );

  const playerOptions = playersByRegistration[teamRegistrationId] ?? [];

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-lg border border-dashed border-black/15 p-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Equipo</span>
        <select
          name="teamRegistrationId"
          value={teamRegistrationId}
          onChange={(e) => setTeamRegistrationId(e.target.value)}
          className="rounded-lg border border-black/15 px-3 py-2"
        >
          {teamOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Jugador</span>
        <select
          name="playerId"
          className="rounded-lg border border-black/15 px-3 py-2"
        >
          <option value="">Sin identificar</option>
          {playerOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Tarjeta</span>
        <select
          name="cardType"
          className="rounded-lg border border-black/15 px-3 py-2"
        >
          <option value="amarilla">Amarilla</option>
          <option value="roja">Roja</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--foreground)]/80">Minuto</span>
        <input
          name="minute"
          type="number"
          min={0}
          max={130}
          className="w-20 rounded-lg border border-black/15 px-3 py-2"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium disabled:opacity-60"
      >
        {isPending ? "Agregando..." : "Agregar tarjeta"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
