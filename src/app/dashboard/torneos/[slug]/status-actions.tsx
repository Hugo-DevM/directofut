"use client";

import { useTransition } from "react";

import { BUTTON_GHOST_SM_ON_DARK } from "@/components/dashboard/ui";

import { updateTournamentStatus } from "../actions";

const TRANSITIONS: Record<string, { to: string; label: string }[]> = {
  borrador: [{ to: "inscripciones_abiertas", label: "Publicar" }],
  inscripciones_abiertas: [
    { to: "en_curso", label: "Marcar en curso" },
    { to: "cancelado", label: "Cancelar" },
  ],
  en_curso: [
    { to: "finalizado", label: "Finalizar" },
    { to: "cancelado", label: "Cancelar" },
  ],
  finalizado: [],
  cancelado: [],
};

export function StatusActions({
  tournamentId,
  slug,
  status,
}: {
  tournamentId: string;
  slug: string;
  status: string;
}) {
  const [isPending, startTransition] = useTransition();
  const options = TRANSITIONS[status] ?? [];

  if (options.length === 0) {
    return null;
  }

  return (
    <div className="flex gap-3">
      {options.map((option) => (
        <button
          key={option.to}
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(() => {
              void updateTournamentStatus(
                tournamentId,
                slug,
                option.to as Parameters<typeof updateTournamentStatus>[2],
              );
            })
          }
          className={BUTTON_GHOST_SM_ON_DARK}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
