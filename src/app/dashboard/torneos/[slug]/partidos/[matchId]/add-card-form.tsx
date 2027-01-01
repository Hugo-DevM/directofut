"use client";

import { useActionState, useState } from "react";

import { Segmented, TextField } from "@/components/panel/fields";
import { SearchableSelect } from "@/components/panel/searchable-select";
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
  const [teamRegistrationId, setTeamRegistrationId] = useState(teamOptions[0]?.id ?? "");
  const [playerId, setPlayerId] = useState("");
  const [cardType, setCardType] = useState<"amarilla" | "roja">("amarilla");

  const playerOptions = playersByRegistration[teamRegistrationId] ?? [];

  return (
    <form
      action={formAction}
      className="grid gap-3 rounded-2xl border-2 border-dashed border-zinc-300 p-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <input type="hidden" name="teamRegistrationId" value={teamRegistrationId} />
      <input type="hidden" name="playerId" value={playerId} />
      <input type="hidden" name="cardType" value={cardType} />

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
        placeholder="Sin identificar"
        options={playerOptions.map((o) => ({ value: o.id, label: o.label }))}
      />
      <Segmented
        label="Tarjeta"
        options={[
          { value: "amarilla", label: "Amarilla" },
          { value: "roja", label: "Roja" },
        ]}
        value={cardType}
        onChange={setCardType}
      />
      <TextField name="minute" label="Minuto" type="number" min={0} max={130} />

      <div className="flex items-end">
        <button type="submit" disabled={isPending} className={BUTTON_GHOST_SM}>
          {isPending ? "Agregando..." : "Agregar tarjeta"}
        </button>
      </div>

      {state?.error ? (
        <p role="alert" className="font-bold text-[#b42318] sm:col-span-2 lg:col-span-5">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
