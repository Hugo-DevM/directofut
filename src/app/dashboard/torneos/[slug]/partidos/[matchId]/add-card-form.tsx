"use client";

import { useActionState, useState } from "react";

import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";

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
      className="flex flex-col gap-3 rounded-2xl border border-dashed border-zinc-300 p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Equipo</span>
        <select
          name="teamRegistrationId"
          value={teamRegistrationId}
          onChange={(e) => setTeamRegistrationId(e.target.value)}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          {teamOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Jugador</span>
        <select
          name="playerId"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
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
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Tarjeta</span>
        <select
          name="cardType"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        >
          <option value="amarilla">Amarilla</option>
          <option value="roja">Roja</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Minuto</span>
        <input
          name="minute"
          type="number"
          min={0}
          max={130}
          className="w-20 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass"
        />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className={BUTTON_GHOST_SM}
      >
        {isPending ? "Agregando..." : "Agregar tarjeta"}
      </button>

      {state?.error ? (
        <p className="w-full text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
