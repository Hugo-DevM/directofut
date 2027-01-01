"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { CaretDown, Check, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";

import { Popover } from "./popover";
import { usePopover } from "./use-popover";

export type SelectOption = {
  value: string;
  label: string;
  description?: string;
  leading?: ReactNode;
};

export function SearchableSelect({
  label,
  hint,
  error,
  options,
  value,
  onChange,
  placeholder = "Elige una opción",
}: {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const [query, setQuery] = useState("");

  const selected = options.find((o) => o.value === value);
  const showSearch = options.length > 7;
  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q),
    );
  }, [options, query]);

  return (
    <div className="relative flex min-w-0 flex-col gap-[7px]" ref={ref}>
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setQuery("");
        }}
        className={`flex min-h-[54px] w-full items-center gap-2.5 rounded-[14px] border-2 bg-white px-4 text-left font-bold outline-none transition-colors ${
          open ? "border-grass ring-4 ring-grass/15" : error ? "border-[#b42318]" : "border-zinc-300 hover:border-zinc-400"
        }`}
      >
        {selected?.leading}
        <span className={`min-w-0 flex-1 truncate ${selected ? "" : "font-medium text-zinc-500"}`}>
          {selected?.label ?? placeholder}
        </span>
        <CaretDown aria-hidden size={16} weight="bold" className="shrink-0 text-zinc-600" />
      </button>

      {hint && !error ? <span className="text-base text-zinc-600">{hint}</span> : null}
      {error ? (
        <span role="alert" className="text-base font-bold text-[#b42318]">
          {error}
        </span>
      ) : null}

      {open ? (
        <Popover>
          {showSearch ? (
            <div className="mb-2 flex items-center gap-2.5 rounded-[14px] border-2 border-zinc-300 px-3.5 py-2">
              <MagnifyingGlass aria-hidden className="text-zinc-600" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar..."
                className="w-full min-w-0 border-0 bg-transparent font-bold outline-none placeholder:font-medium placeholder:text-zinc-500"
              />
            </div>
          ) : null}
          <div className="flex max-h-[330px] flex-col gap-0.5 overflow-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-base text-zinc-600">Sin resultados.</p>
            ) : (
              filtered.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={o.value === value}
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-[48px] w-full items-center gap-3 rounded-[11px] px-3 text-left font-bold ${
                    o.value === value ? "bg-[#d7efe0]" : "hover:bg-surface"
                  }`}
                >
                  {o.leading}
                  <span className="min-w-0 flex-1">
                    {o.label}
                    {o.description ? (
                      <span className="block text-base font-medium text-zinc-600">{o.description}</span>
                    ) : null}
                  </span>
                  <Check
                    aria-hidden
                    size={18}
                    weight="bold"
                    className={`ml-auto shrink-0 text-grass ${o.value === value ? "" : "invisible"}`}
                  />
                </button>
              ))
            )}
          </div>
        </Popover>
      ) : null}
    </div>
  );
}
