"use client";

import { SectionKicker } from "./section-kicker";
import { scoreboardDots } from "./seven-segment";
import { useGoals } from "./goals-provider";

export function GoalBoard() {
  const { goals, score, reset } = useGoals();
  const { on, off } = scoreboardDots(goals);

  return (
    <section
      id="captura"
      className="px-4 pt-10 pb-22 text-zinc-50 sm:px-8 md:px-16"
      style={{ background: "linear-gradient(#09090b 74%, #ffffff 74%)" }}
    >
      <SectionKicker n={4} label="Captura" tone="dark" />
      <div className="my-14 flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <h2 className="font-display m-0 text-[clamp(38px,5.2vw,76px)] leading-[0.94] font-extrabold tracking-[-0.025em] uppercase">
          Un gol se captura
          <span className="ml-0 block md:ml-[clamp(0px,9vw,130px)]">
            una sola vez
          </span>
        </h2>
        <p className="m-0 flex-[0_1_340px] text-zinc-300">
          Mételo aquí y sube a revisar: ya cambiaron el partido, la tabla y
          los goles del 10.
        </p>
      </div>
      <div className="mx-auto max-w-[1120px] overflow-hidden rounded-2xl border-[10px] border-zinc-800 bg-[#0c0c0f]">
        <svg
          role="img"
          aria-label={`Marcador: ${goals} a 0`}
          viewBox="0 0 48 16"
          className="block w-full"
        >
          <path d={off} stroke="#212126" strokeWidth={0.7} strokeLinecap="round" fill="none" />
          <path d={on} stroke="#ffb224" strokeWidth={0.8} strokeLinecap="round" fill="none" />
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-x-7 gap-y-3 border-t border-zinc-800 px-7 py-5.5">
          <button
            type="button"
            onClick={score}
            className="cta min-h-[54px] rounded-full border-0 bg-amber px-7.5 text-[19px] font-extrabold text-amber-ink"
          >
            Meter gol
          </button>
          <button
            type="button"
            onClick={reset}
            className="min-h-12 border-0 bg-transparent text-[17px] font-semibold text-zinc-300 underline underline-offset-4"
          >
            Volver a 0 a 0
          </button>
        </div>
      </div>
    </section>
  );
}
