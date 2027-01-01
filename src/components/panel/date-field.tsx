"use client";

import { useState } from "react";

import { CalendarBlank } from "@phosphor-icons/react/dist/ssr";

import { longLabel, monthGrid, monthOf, shiftMonth, todayIso } from "@/lib/panel/date";

import { CalendarGrid } from "./calendar-grid";
import { Popover } from "./popover";
import { usePopover } from "./use-popover";

export function DateField({
  label,
  hint,
  error,
  value,
  onChange,
  min,
  align = "left",
}: {
  label?: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  align?: "left" | "right";
}) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const [monthIso, setMonthIso] = useState(() => monthOf(value || todayIso()));

  const { monthLabel, days } = monthGrid(monthIso, {
    min,
    isSelected: (iso) => iso === value,
  });

  return (
    <div className="relative flex min-w-0 flex-col gap-[7px]" ref={ref}>
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setMonthIso(monthOf(value || todayIso()));
          setOpen(!open);
        }}
        className={`flex min-h-[54px] w-full items-center gap-2.5 rounded-[14px] border-2 bg-white px-4 text-left font-bold outline-none transition-colors ${
          open ? "border-grass ring-4 ring-grass/15" : error ? "border-[#b42318]" : "border-zinc-300 hover:border-zinc-400"
        }`}
      >
        <CalendarBlank aria-hidden className="text-zinc-600" />
        <span className={value ? "" : "font-medium text-zinc-500"}>
          {value ? longLabel(value) : "Elige el día"}
        </span>
      </button>

      {hint && !error ? <span className="text-base text-zinc-600">{hint}</span> : null}
      {error ? (
        <span role="alert" className="text-base font-bold text-[#b42318]">
          {error}
        </span>
      ) : null}

      {open ? (
        <Popover align={align}>
          <CalendarGrid
            monthLabel={monthLabel}
            days={days}
            onPrevMonth={() => setMonthIso(shiftMonth(monthIso, -1))}
            onNextMonth={() => setMonthIso(shiftMonth(monthIso, 1))}
            onPick={(iso) => {
              onChange(iso);
              setOpen(false);
            }}
          />
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200 pt-3">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="rounded-full border-0 bg-transparent py-2.5 font-extrabold text-grass underline underline-offset-4 hover:text-foreground"
            >
              Borrar
            </button>
            <button
              type="button"
              onClick={() => {
                const today = todayIso();
                onChange(today);
                setMonthIso(monthOf(today));
                setOpen(false);
              }}
              className="rounded-full border-2 border-zinc-300 px-4 py-2 font-bold hover:border-zinc-500"
            >
              Hoy
            </button>
          </div>
        </Popover>
      ) : null}
    </div>
  );
}
