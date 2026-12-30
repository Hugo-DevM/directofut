"use client";

import { useGoals } from "../goals-provider";
import { MatchCanvasCaption } from "./caption";

/**
 * Espacio reservado del mismo tamaño que el `<canvas>` real, para que la
 * página no brinque mientras carga el chunk dinámico (`next/dynamic`).
 */
export function MatchCanvasPlaceholder() {
  const { goals, score } = useGoals();

  return (
    <div className="px-3 sm:px-4 md:px-6">
      <MatchCanvasCaption />
      <div
        onClick={score}
        className="relative h-[clamp(300px,37vw,560px)] cursor-pointer overflow-hidden rounded-2xl bg-forest"
      >
        <div className="pointer-events-none absolute top-3 left-3 flex items-stretch overflow-hidden rounded-xl text-[17px] leading-10 font-bold text-white sm:top-4 sm:left-4 md:top-6 md:left-6">
          <span className="flex items-center gap-2.5 bg-zinc-950 px-3.5">
            <span aria-hidden className="h-3 w-3 rounded-sm bg-amber" />
            Local
          </span>
          <span className="font-mono bg-amber px-3.5 text-amber-ink">
            {goals} - 0
          </span>
          <span className="flex items-center gap-2.5 bg-zinc-950 px-3.5">
            Visita
            <span aria-hidden className="h-3 w-3 rounded-sm bg-zinc-50" />
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            score();
          }}
          className="cta absolute right-3 bottom-3 min-h-12 rounded-full border-0 bg-amber px-6 text-lg font-extrabold text-amber-ink sm:right-4 sm:bottom-4 md:right-6 md:bottom-6"
        >
          Tirar a gol
        </button>
      </div>
    </div>
  );
}
