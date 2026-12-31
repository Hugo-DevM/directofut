"use client";

import { useTransition } from "react";

import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";

import { updateMatchStatus } from "./actions";

const TRANSITIONS: Record<string, { to: string; label: string }[]> = {
  programado: [
    { to: "confirmado", label: "Confirmar" },
    { to: "suspendido", label: "Suspender" },
    { to: "cancelado", label: "Cancelar" },
  ],
  confirmado: [
    { to: "jugado", label: "Marcar jugado" },
    { to: "suspendido", label: "Suspender" },
    { to: "cancelado", label: "Cancelar" },
  ],
  suspendido: [
    { to: "programado", label: "Reprogramar" },
    { to: "cancelado", label: "Cancelar" },
  ],
  jugado: [],
  cancelado: [],
};

export function MatchStatusActions({
  matchId,
  slug,
  status,
}: {
  matchId: string;
  slug: string;
  status: string;
}) {
  const [isPending, startTransition] = useTransition();
  const options = TRANSITIONS[status] ?? [];

  if (options.length === 0) {
    return null;
  }

  return (
    <div className="flex gap-2">
      {options.map((option) => (
        <button
          key={option.to}
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(() => {
              void updateMatchStatus(
                matchId,
                slug,
                option.to as Parameters<typeof updateMatchStatus>[2],
              );
            })
          }
          className={BUTTON_GHOST_SM}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
