"use client";

import { useActionState, useState } from "react";

import { TextField } from "@/components/panel/fields";
import { SearchableSelect } from "@/components/panel/searchable-select";
import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";

import { addMatchGoal } from "./actions";

type Option = { id: string; label: string };

export function AddGoalForm({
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
  const boundAction = addMatchGoal.bind(null, matchId, slug);
  const [state, formAction, isPending] = useActionState(boundAction, null);
  const [teamRegistrationId, setTeamRegistrationId] = useState(teamOptions[0]?.id ?? "");
  const [playerId, setPlayerId] = useState("");

  const playerOptions = playersByRegistration[teamRegistrationId] ?? [];

  return (
    <form
      action={formAction}
      className="grid gap-3 rounded-2xl border-2 border-dashed border-zinc-300 p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <input type="hidden" name="teamRegistrationId" value={teamRegistrationId} />
      <input type="hidden" name="playerId" value={playerId} />

      <SearchableSelect
        label="Equipo"
        value={teamRegistrationId}
        onChange={(v) => {
          setTeamRegistrationId(v);
          setPlayerId("");
        }}
        options={teamOptions.map((o) => ({ value: o.id, label: o.label }))}
      />
      <SearchableSelect
        label="Jugador"
        value={playerId}
        onChange={setPlayerId}
        placeholder="Autogol / sin identificar"
        options={playerOptions.map((o) => ({ value: o.id, label: o.label }))}
      />
      <TextField name="minute" label="Minuto" type="number" min={0} max={130} />

      <div className="flex items-end">
        <button type="submit" disabled={isPending} className={BUTTON_GHOST_SM}>
          {isPending ? "Agregando..." : "Agregar gol"}
        </button>
      </div>

      {state?.error ? (
        <p role="alert" className="font-bold text-[#b42318] sm:col-span-2 lg:col-span-4">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
