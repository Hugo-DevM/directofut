import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-zinc-200 bg-white p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="text-xs font-semibold tracking-wide text-grass uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-[clamp(26px,3vw,38px)] leading-[0.95] font-extrabold tracking-[-0.02em] text-forest uppercase">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-zinc-600">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "amber" | "forest" | "zinc" | "red";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-surface text-zinc-800",
    amber: "bg-amber text-amber-ink",
    forest: "bg-forest text-white",
    zinc: "bg-zinc-950 text-white",
    red: "bg-red-600 text-white",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function StatTile({
  label,
  value,
  children,
}: {
  label: string;
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Panel className="flex flex-col gap-3">
      <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
        {label}
      </p>
      <p className="font-mono text-4xl leading-none font-semibold tracking-[-0.03em] text-forest">
        {value}
      </p>
      {children ? (
        <div className="flex flex-col gap-1 text-sm text-zinc-700">
          {children}
        </div>
      ) : null}
    </Panel>
  );
}

export const BUTTON_PRIMARY =
  "inline-flex items-center justify-center rounded-full bg-amber px-5 py-2 text-sm font-bold text-amber-ink transition-opacity hover:opacity-90 disabled:opacity-60";

export const BUTTON_DARK =
  "inline-flex items-center justify-center rounded-full bg-zinc-950 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-grass disabled:opacity-60";

export const BUTTON_GHOST =
  "inline-flex items-center justify-center rounded-full border border-zinc-300 px-5 py-2 text-sm font-semibold text-zinc-800 transition-colors hover:bg-surface disabled:opacity-60";

export const BUTTON_GHOST_SM =
  "inline-flex items-center justify-center rounded-full border border-zinc-300 px-3.5 py-1.5 text-xs font-semibold text-zinc-800 transition-colors hover:bg-surface disabled:opacity-60";

// Para botones secundarios sobre un fondo oscuro (ej. la franja bg-forest de
// las cabeceras) — BUTTON_GHOST_SM usa texto oscuro y queda ilegible ahí.
export const BUTTON_GHOST_SM_ON_DARK =
  "inline-flex items-center justify-center rounded-full border border-white/30 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-60";

export const LINK_SUBTLE = "text-sm font-semibold text-grass underline underline-offset-4";

export function BackLink({
  href,
  children,
  tone = "dark-bg",
}: {
  href: string;
  children: ReactNode;
  tone?: "dark-bg" | "light-bg";
}) {
  const toneClasses =
    tone === "dark-bg"
      ? "text-[#9fd4b3] hover:text-white"
      : "text-grass hover:text-forest";

  return (
    <Link
      href={href}
      className={`inline-flex w-fit items-center gap-1.5 text-sm font-semibold transition-colors ${toneClasses}`}
    >
      <ArrowLeft aria-hidden weight="bold" size={16} />
      {children}
    </Link>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-zinc-300 bg-surface/60 px-4 py-6 text-center text-sm text-zinc-600">
      {children}
    </p>
  );
}
