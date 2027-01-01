"use client";

import { useState } from "react";

import { CalendarBlank } from "@phosphor-icons/react/dist/ssr";

import { addDays, longLabel, monthGrid, monthOf, shiftMonth, todayIso, weeksBetween } from "@/lib/panel/date";

import { CalendarGrid } from "./calendar-grid";
import { Popover } from "./popover";
import { usePopover } from "./use-popover";

export type DateRange = { start: string; end: string };

const SHORTCUTS: [number, string][] = [
  [13, "3 meses"],
  [26, "6 meses"],
  [39, "9 meses"],
];

export function DateRangeField({
  label,
  hint,
  error,
  value,
  onChange,
  min,
}: {
  label?: string;
  hint?: string;
  error?: string;
  value: DateRange;
  onChange: (value: DateRange) => void;
  min?: string;
}) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const [monthIso, setMonthIso] = useState(() => monthOf(value.start || todayIso()));

  const { monthLabel, days } = monthGrid(monthIso, {
    min,
    isSelected: (iso) => iso === value.start || iso === value.end,
    inRange: (iso) => Boolean(value.start && value.end && iso > value.start && iso < value.end),
  });

  function pick(iso: string) {
    if (!value.start || value.end) {
      onChange({ start: iso, end: "" });
    } else if (iso < value.start) {
      onChange({ start: iso, end: "" });
    } else {
      onChange({ start: value.start, end: iso });
      setOpen(false);
    }
  }

  const duration =
    value.start && value.end
      ? `${weeksBetween(value.start, value.end)} semanas`
      : value.start
        ? "Toca el último día"
        : "Toca el primer día";

  return (
    <div className="relative flex min-w-0 flex-col gap-[7px]" ref={ref}>
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setMonthIso(monthOf(value.start || todayIso()));
          setOpen(!open);
        }}
        className={`flex min-h-[54px] w-full flex-wrap items-center gap-2.5 rounded-[14px] border-2 bg-white px-4 text-left font-bold outline-none transition-colors ${
          open ? "border-grass ring-4 ring-grass/15" : error ? "border-[#b42318]" : "border-zinc-300 hover:border-zinc-400"
        }`}
      >
        <CalendarBlank aria-hidden className="shrink-0 text-zinc-600" />
        <span className={value.start ? "" : "font-medium text-zinc-500"}>
          {value.start ? longLabel(value.start) : "Elige el día"}
        </span>
        <span aria-hidden className="text-zinc-400">
          –
        </span>
        <span className={value.end ? "" : "font-medium text-zinc-500"}>
          {value.end ? longLabel(value.end) : value.start ? "Ahora el final" : "Elige el día"}
        </span>
        <span className="ml-auto text-base font-semibold text-zinc-600">{duration}</span>
      </button>

      {hint && !error ? <span className="text-base text-zinc-600">{hint}</span> : null}
      {error ? (
        <span role="alert" className="text-base font-bold text-[#b42318]">
          {error}
        </span>
      ) : null}

      {open ? (
        <Popover>
          <div className="mb-3 flex flex-wrap gap-2">
            {SHORTCUTS.map(([addWeeks, text]) => (
              <button
                key={text}
                type="button"
                onClick={() => {
                  const start = value.start || todayIso();
                  onChange({ start, end: addDays(start, addWeeks * 7) });
                }}
                className="inline-flex min-h-[38px] items-center rounded-full border-2 border-zinc-300 px-3.5 text-base font-bold hover:border-zinc-500"
              >
                {text}
              </button>
            ))}
          </div>
          <CalendarGrid
            monthLabel={monthLabel}
            days={days}
            onPrevMonth={() => setMonthIso(shiftMonth(monthIso, -1))}
            onNextMonth={() => setMonthIso(shiftMonth(monthIso, 1))}
            onPick={pick}
          />
          <div className="mt-3 border-t border-zinc-200 pt-3">
            <button
              type="button"
              onClick={() => onChange({ start: "", end: "" })}
              className="rounded-full border-0 bg-transparent py-2.5 font-extrabold text-grass underline underline-offset-4 hover:text-foreground"
            >
              Borrar
            </button>
          </div>
        </Popover>
      ) : null}
    </div>
  );
}
