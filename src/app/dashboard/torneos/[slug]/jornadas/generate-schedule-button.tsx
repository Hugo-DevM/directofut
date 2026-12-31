"use client";

import { useState, useTransition } from "react";

import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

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
        className={`w-fit ${BUTTON_PRIMARY}`}
      >
        {isPending ? "Generando..." : "Generar calendario automáticamente"}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
