"use client";

import { useState } from "react";
import Link from "next/link";

import { Segmented } from "@/components/panel/fields";
import { EmptyVoid, PanelCard } from "@/components/panel/layout";
import { StatusPill } from "@/components/panel/status-pill";
import { statusLabel, statusTone } from "@/lib/tournaments/labels";

type Tournament = { id: string; name: string; slug: string; status: string };

const FILTERS = [
  { value: "todos", label: "Todos" },
  { value: "inscripciones_abiertas", label: "Inscripciones" },
  { value: "en_curso", label: "En curso" },
  { value: "finalizado", label: "Finalizados" },
] as const;

export function TournamentsList({
  tournaments,
  canManage,
}: {
  tournaments: Tournament[];
  canManage: boolean;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("todos");
  const filtered = tournaments.filter((t) => filter === "todos" || t.status === filter);

  return (
    <div className="flex flex-col gap-4">
      <Segmented options={[...FILTERS]} value={filter} onChange={setFilter} />

      {filtered.length === 0 ? (
        <EmptyVoid
          title={tournaments.length === 0 ? "Todavía no hay torneos" : "Nada con ese filtro"}
          description={
            tournaments.length === 0
              ? canManage
                ? "Crea el primero para empezar a inscribir equipos."
                : "Cuando tu organización publique uno, aparecerá aquí."
              : "Prueba con otro filtro."
          }
        />
      ) : (
        <PanelCard className="p-0">
          <ul className="divide-y divide-zinc-200">
            {filtered.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/dashboard/torneos/${t.slug}`}
                  className="flex items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-surface"
                >
                  <span className="font-extrabold">{t.name}</span>
                  <StatusPill tone={statusTone(t.status)}>{statusLabel(t.status)}</StatusPill>
                </Link>
              </li>
            ))}
          </ul>
        </PanelCard>
      )}
    </div>
  );
}
