"use client";

import { useId, useState } from "react";
import type { InputHTMLAttributes } from "react";

const INPUT_BASE =
  "h-14 w-full rounded-2xl border-2 bg-surface px-[18px] text-lg font-semibold text-foreground outline-none transition-colors placeholder:text-zinc-500 focus:border-grass focus:bg-white focus:ring-4 focus:ring-grass/15";

export const AUTH_SUBMIT_BUTTON =
  "h-[60px] rounded-full border-0 bg-zinc-950 text-xl font-extrabold text-white transition-colors hover:bg-grass disabled:opacity-60";

export const AUTH_ALT_BUTTON =
  "h-14 rounded-full border-2 border-zinc-300 bg-white text-lg font-bold text-foreground transition-colors hover:bg-surface disabled:opacity-60";

export function AuthTextField({
  name,
  label,
  error,
  className = "",
  ...inputProps
}: {
  name: string;
  label: string;
  error?: string;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-[7px] ${className}`}>
      <label htmlFor={id} className="text-base font-bold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={Boolean(error)}
        className={`${INPUT_BASE} ${error ? "border-[#b42318]" : "border-transparent"}`}
        {...inputProps}
      />
      {error ? (
        <span id={`${id}-error`} role="alert" className="text-base font-semibold text-[#b42318]">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function AuthPasswordField({
  name,
  label,
  error,
  autoComplete,
  onValueChange,
  onVisibilityChange,
  onFocus,
  onBlur,
}: {
  name: string;
  label: string;
  error?: string;
  autoComplete?: string;
  onValueChange?: (value: string) => void;
  onVisibilityChange?: (visible: boolean) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const id = useId();
  const [show, setShow] = useState(false);

  const toggle = () => {
    const next = !show;
    setShow(next);
    onVisibilityChange?.(next);
  };

  return (
    <div className="flex min-w-0 flex-col gap-[7px]">
      <label htmlFor={id} className="text-base font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder="Mínimo 8 caracteres"
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={Boolean(error)}
          onChange={(e) => onValueChange?.(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          className={`${INPUT_BASE} pr-[58px] ${error ? "border-[#b42318]" : "border-transparent"}`}
        />
        <button
          type="button"
          onClick={toggle}
          aria-pressed={show}
          aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute top-1.5 right-1.5 flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-foreground"
        >
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
            <path d="M128 56C48 56 16 128 16 128s32 72 112 72 112-72 112-72-32-72-112-72Z" />
            <circle cx="128" cy="128" r="36" />
            <path d={show ? "M0 0" : "M48 40L208 216"} />
          </svg>
        </button>
      </div>
      {error ? (
        <span id={`${id}-error`} role="alert" className="text-base font-semibold text-[#b42318]">
          {error}
        </span>
      ) : null}
    </div>
  );
}
