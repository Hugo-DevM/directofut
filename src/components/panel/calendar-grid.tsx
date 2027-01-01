"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";

import { DIAS, type CalendarDay } from "@/lib/panel/date";

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function CalendarGrid({
  monthLabel,
  days,
  onPrevMonth,
  onNextMonth,
  onPick,
}: {
  monthLabel: string;
  days: CalendarDay[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onPick: (iso: string) => void;
}) {
  return (
    <div className="w-[336px] max-w-full">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevMonth}
          aria-label="Mes anterior"
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100"
        >
          <CaretLeft aria-hidden size={16} weight="bold" />
        </button>
        <span className="font-extrabold capitalize">{monthLabel}</span>
        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Mes siguiente"
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-zinc-100"
        >
          <CaretRight aria-hidden size={16} weight="bold" />
        </button>
      </div>
      <div className="grid grid-cols-7 py-2.5 text-center text-base text-zinc-600">
        {WEEK_ORDER.map((i) => (
          <span key={i}>{DIAS[i]}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-[3px]">
        {days.map((d) => (
          <button
            key={d.iso}
            type="button"
            disabled={d.disabled}
            aria-pressed={d.selected}
            onClick={() => onPick(d.iso)}
            className={`relative h-11 rounded-xl font-bold transition-colors ${
              d.disabled
                ? "cursor-not-allowed text-zinc-400 line-through"
                : "hover:bg-zinc-100"
            } ${d.out && !d.disabled ? "font-medium text-zinc-500" : ""} ${
              d.inRange ? "rounded-none bg-[#d7efe0]" : ""
            } ${d.selected ? "rounded-xl bg-forest text-white" : ""}`}
          >
            {d.n}
            {d.isToday && !d.selected ? (
              <span
                aria-hidden
                className="absolute bottom-[5px] left-1/2 h-[5px] w-[5px] -translate-x-1/2 rounded-full bg-[#c77700]"
              />
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}
