"use client";

import { useId } from "react";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

import { Minus, Plus } from "@phosphor-icons/react/dist/ssr";

const INPUT_BASE =
  "flex min-h-[54px] w-full items-center gap-2.5 rounded-[14px] border-2 bg-white px-4 font-bold text-foreground outline-none transition-colors placeholder:font-medium placeholder:text-zinc-500 focus-within:border-grass focus-within:ring-4 focus-within:ring-grass/15";

function FieldChrome({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label?: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-[7px]">
      {label ? (
        <label htmlFor={htmlFor} className="text-base font-extrabold">
          {label}
        </label>
      ) : null}
      {children}
      {hint && !error ? <span className="text-base text-zinc-600">{hint}</span> : null}
      {error ? (
        <span role="alert" className="text-base font-bold text-[#b42318]">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  icon,
  className = "",
  ...props
}: {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <FieldChrome label={label} hint={hint} error={error} htmlFor={id}>
      <div className={`${INPUT_BASE} ${error ? "border-[#b42318]" : "border-zinc-300"} ${className}`}>
        {icon ? (
          <span aria-hidden className="text-zinc-600">
            {icon}
          </span>
        ) : null}
        <input
          id={id}
          className="h-[50px] w-full min-w-0 border-0 bg-transparent p-0 font-bold outline-none"
          {...props}
        />
      </div>
    </FieldChrome>
  );
}

export function TextareaField({
  label,
  hint,
  error,
  className = "",
  rows = 3,
  ...props
}: {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <FieldChrome label={label} hint={hint} error={error} htmlFor={id}>
      <textarea
        id={id}
        rows={rows}
        className={`min-h-[104px] w-full rounded-[14px] border-2 bg-white px-4 py-3.5 leading-[1.4] font-bold outline-none transition-colors placeholder:font-medium placeholder:text-zinc-500 focus:border-grass focus:ring-4 focus:ring-grass/15 ${
          error ? "border-[#b42318]" : "border-zinc-300"
        } ${className}`}
        {...props}
      />
    </FieldChrome>
  );
}

export function MoneyField({
  label,
  hint,
  error,
  value,
  onChange,
  placeholder = "0",
}: {
  label?: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <FieldChrome label={label} hint={hint} error={error} htmlFor={id}>
      <div className={`${INPUT_BASE} ${error ? "border-[#b42318]" : "border-zinc-300"}`}>
        <span aria-hidden className="text-zinc-600">
          $
        </span>
        <input
          id={id}
          inputMode="numeric"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
          className="h-[50px] w-full min-w-0 border-0 bg-transparent p-0 font-bold outline-none"
        />
      </div>
    </FieldChrome>
  );
}

export function NumberStepper({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max = 999,
}: {
  label?: string;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  const id = useId();
  return (
    <FieldChrome label={label} hint={hint} htmlFor={id}>
      <div className="grid min-h-[54px] grid-cols-[50px_minmax(0,1fr)_50px] overflow-hidden rounded-[14px] border-2 border-zinc-300 bg-white focus-within:border-grass focus-within:ring-4 focus-within:ring-grass/15">
        <button
          type="button"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label="Menos"
          className="flex items-center justify-center bg-surface hover:bg-zinc-200 disabled:cursor-not-allowed disabled:text-zinc-400 disabled:bg-zinc-100"
        >
          <Minus aria-hidden size={16} weight="bold" />
        </button>
        <input
          id={id}
          value={value}
          inputMode="numeric"
          onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, "")) || 0;
            onChange(Math.min(max, Math.max(min, n)));
          }}
          className="w-full border-0 bg-transparent text-center font-mono text-xl font-semibold outline-none"
        />
        <button
          type="button"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label="Más"
          className="flex items-center justify-center bg-surface hover:bg-zinc-200 disabled:cursor-not-allowed disabled:text-zinc-400 disabled:bg-zinc-100"
        >
          <Plus aria-hidden size={16} weight="bold" />
        </button>
      </div>
    </FieldChrome>
  );
}

export function ScoreInput({
  value,
  onChange,
  teamLabel,
}: {
  value: number;
  onChange: (value: number) => void;
  teamLabel: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={`Quitar gol a ${teamLabel}`}
        disabled={value <= 0}
        onClick={() => onChange(Math.max(0, value - 1))}
        className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface hover:bg-zinc-200 disabled:cursor-not-allowed disabled:text-zinc-400"
      >
        <Minus aria-hidden size={18} weight="bold" />
      </button>
      <output className="flex h-[54px] w-[50px] items-center justify-center rounded-[10px] bg-zinc-950 font-mono text-[31px] font-semibold text-amber">
        {value}
      </output>
      <button
        type="button"
        aria-label={`Gol de ${teamLabel}`}
        onClick={() => onChange(value + 1)}
        className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface hover:bg-zinc-200"
      >
        <Plus aria-hidden size={18} weight="bold" />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-col gap-[7px]">
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <div className="flex flex-wrap gap-1 rounded-[14px] bg-zinc-200 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-[46px] flex-1 rounded-[11px] px-3.5 py-1 font-bold whitespace-nowrap transition-colors ${
              value === o.value ? "bg-white shadow-sm" : "hover:bg-zinc-100"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Chips<T extends string>({
  options,
  values,
  onToggle,
  label,
}: {
  options: { value: T; label: string }[];
  values: T[];
  onToggle: (value: T) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-col gap-[7px]">
      {label ? <span className="text-base font-extrabold">{label}</span> : null}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = values.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(o.value)}
              className={`inline-flex min-h-[46px] items-center gap-2 rounded-full border-2 px-[17px] font-bold transition-colors ${
                active
                  ? "border-forest bg-forest text-white"
                  : "border-zinc-300 bg-white hover:border-zinc-500"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-start gap-3.5 py-1 text-left"
    >
      <span
        aria-hidden
        className={`relative h-[30px] w-[52px] shrink-0 rounded-full transition-colors ${
          checked ? "bg-grass" : "bg-zinc-400"
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] h-6 w-6 rounded-full bg-white transition-transform ${
            checked ? "translate-x-[22px]" : ""
          }`}
        />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-extrabold">{label}</span>
        {hint ? <span className="text-base text-zinc-600">{hint}</span> : null}
      </span>
    </button>
  );
}
