"use client";

import { useGoals } from "../goals-provider";
import { useMatchCanvas } from "./use-match-canvas";
import { MatchCanvasCaption } from "./caption";

export function MatchCanvas() {
  const { goals, score } = useGoals();
  const { canvasRef, handlePointerMove, handlePointerLeave, shoot } = useMatchCanvas(score);

  return (
    <div className="px-3 sm:px-4 md:px-6">
      <MatchCanvasCaption />
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={shoot}
        className="relative h-[clamp(300px,37vw,560px)] cursor-pointer overflow-hidden rounded-2xl bg-forest"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Partido animado de fut 7 de noche: los jugadores corren, se pasan el balón y tiran a gol"
          className="block h-full w-full"
        />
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
            shoot();
          }}
          className="cta absolute right-3 bottom-3 min-h-12 rounded-full border-0 bg-amber px-6 text-lg font-extrabold text-amber-ink sm:right-4 sm:bottom-4 md:right-6 md:bottom-6"
        >
          Tirar a gol
        </button>
      </div>
    </div>
  );
}
