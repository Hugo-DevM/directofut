"use client";

import { Clock, Minus, Plus } from "@phosphor-icons/react/dist/ssr";

import { Popover } from "./popover";
import { usePopover } from "./use-popover";

const HOURS = Array.from({ length: 17 }, (_, i) => i + 7); // 07..23
const MINUTES = [0, 15, 30, 45] as const;

function parse(value: string): { h: number; m: number } {
  if (!value) return { h: 20, m: 0 };
  const [h, m] = value.split(":").map(Number);
  return { h: h || 0, m: m || 0 };
}

function format(h: number, m: number): string {
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function ampm(h: number, m: number): string {
  const period = h < 12 ? "a.m." : "p.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function TimeField({
  label,
  hint,
  error,
  value,
  onChange,
}: {
  label?: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const { h, m } = parse(value);

  function shift(minutes: number) {
    const total = ((h * 60 + m + minutes) % (24 * 60) + 24 * 60) % (24 * 60);
    onChange(format(Math.floor(total / 60), total % 60));
  }

  return (
    <div className="relative flex min-w-0 flex-col gap-[7px]" ref={ref}>
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex min-h-[54px] w-full items-center gap-2.5 rounded-[14px] border-2 bg-white px-4 text-left font-bold outline-none transition-colors ${
          open ? "border-grass ring-4 ring-grass/15" : error ? "border-[#b42318]" : "border-zinc-300 hover:border-zinc-400"
        }`}
      >
        <Clock aria-hidden className="text-zinc-600" />
        <span>{value ? format(h, m) : "Elige la hora"}</span>
        {value ? <span className="text-base font-semibold text-zinc-500">({ampm(h, m)})</span> : null}
      </button>

      {hint && !error ? <span className="text-base text-zinc-600">{hint}</span> : null}
      {error ? (
        <span role="alert" className="text-base font-bold text-[#b42318]">
          {error}
        </span>
      ) : null}

      {open ? (
        <Popover className="w-[352px] max-w-[calc(100vw-68px)]">
          <div className="grid grid-cols-6 gap-1.5">
            {HOURS.map((hour) => (
              <button
                key={hour}
                type="button"
                aria-pressed={h === hour}
                onClick={() => onChange(format(hour, m))}
                className={`h-11 rounded-[11px] font-semibold ${
                  h === hour ? "bg-forest text-white" : "bg-surface hover:bg-zinc-200"
                }`}
              >
                {String(hour).padStart(2, "0")}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-1 rounded-[14px] bg-zinc-200 p-1">
            {MINUTES.map((minute) => (
              <button
                key={minute}
                type="button"
                aria-pressed={m === minute}
                onClick={() => onChange(format(h, minute))}
                className={`min-h-[46px] flex-1 rounded-[11px] font-bold ${
                  m === minute ? "bg-white shadow-sm" : "hover:bg-zinc-100"
                }`}
              >
                {String(minute).padStart(2, "0")}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200 pt-3">
            <button
              type="button"
              onClick={() => shift(-15)}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-zinc-300 px-3.5 py-2 font-bold hover:border-zinc-500"
            >
              <Minus aria-hidden size={14} weight="bold" /> 15 min
            </button>
            <button
              type="button"
              onClick={() => shift(15)}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-zinc-300 px-3.5 py-2 font-bold hover:border-zinc-500"
            >
              <Plus aria-hidden size={14} weight="bold" /> 15 min
            </button>
          </div>
        </Popover>
      ) : null}
    </div>
  );
}
