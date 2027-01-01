"use client";

import { useState } from "react";

import { SearchableSelect } from "@/components/panel/searchable-select";

export type TeamNextMatch = {
  opponentName: string;
  when: string | null;
} | null;

export function TrackMyTeam({
  teams,
  nextMatchByTeam,
}: {
  teams: { value: string; label: string }[];
  nextMatchByTeam: Record<string, TeamNextMatch>;
}) {
  const [selected, setSelected] = useState("");
  const next = selected ? nextMatchByTeam[selected] : null;

  return (
    <div className="flex flex-col gap-3.5">
      <SearchableSelect
        label="Equipo"
        options={teams}
        value={selected}
        onChange={setSelected}
        placeholder="Elige tu equipo"
      />
      {selected && next ? (
        <div className="rounded-[14px] bg-forest px-4.5 py-4 text-white">
          <span className="text-[#b9d6c5]">Tu próximo partido</span>
          <p className="font-display mt-1.5 text-[28px] leading-none font-extrabold uppercase">
            vs {next.opponentName}
          </p>
          <span className="font-mono text-amber">
            {next.when ?? "Fecha por definir"}
          </span>
        </div>
      ) : selected ? (
        <p className="text-zinc-600">Sin partidos programados todavía.</p>
      ) : null}
    </div>
  );
}
