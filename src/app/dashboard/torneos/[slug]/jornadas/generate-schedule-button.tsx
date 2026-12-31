"use client";

import { useState, useTransition } from "react";

import { generateSchedule } from "./actions";

export function GenerateScheduleButton({
  tournamentId,
  slug,
}: {
  tournamentId: string;
  slug: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await generateSchedule(tournamentId, slug);
            setError(result?.error ?? null);
          })
        }
        className="w-fit rounded-full bg-[var(--color-amber)] px-5 py-2 text-sm font-medium text-[var(--color-amber-ink)] disabled:opacity-60"
      >
        {isPending ? "Generando..." : "Generar calendario automáticamente"}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
