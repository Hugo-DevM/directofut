"use client";

import { useTransition } from "react";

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
          className="rounded-full border border-black/15 px-3 py-1 text-xs font-medium disabled:opacity-60"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
