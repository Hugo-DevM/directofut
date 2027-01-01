"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { CheckCircle, Warning, XCircle } from "@phosphor-icons/react/dist/ssr";

export function PanelPageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div>
        {eyebrow ? <p className="font-bold text-grass">{eyebrow}</p> : null}
        <h1 className="font-display text-[clamp(30px,4vw,44px)] leading-[0.96] font-extrabold tracking-[-0.02em] uppercase">
          {title}
        </h1>
        {description ? <p className="mt-2 max-w-[60ch] text-zinc-600">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function PanelCard({
  children,
  className = "",
  dark = false,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  dark?: boolean;
} & ComponentPropsWithoutRef<"section">) {
  return (
    <section
      className={`min-w-0 rounded-2xl p-6 ${dark ? "bg-forest text-white" : "bg-white"} ${className}`}
      {...rest}
    >
      {children}
    </section>
  );
}

export function EmptyVoid({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl bg-white p-6 sm:flex-row sm:items-center sm:gap-7 sm:p-[30px]">
      <div>
        <h3 className="text-xl font-extrabold">{title}</h3>
        {description ? <p className="mt-2 max-w-[52ch] text-zinc-600">{description}</p> : null}
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </div>
  );
}

const WARN_TONES = {
  warn: { bg: "bg-[#ffe9bf]", text: "text-amber-ink", Icon: Warning },
  ok: { bg: "bg-[#d7efe0]", text: "text-forest", Icon: CheckCircle },
  no: { bg: "bg-[#fbe0dc]", text: "text-[#701208]", Icon: XCircle },
} as const;

export function WarnBanner({
  tone = "warn",
  children,
  action,
}: {
  tone?: keyof typeof WARN_TONES;
  children: ReactNode;
  action?: ReactNode;
}) {
  const t = WARN_TONES[tone];
  const Icon = t.Icon;
  return (
    <div className={`flex items-start gap-3.5 rounded-2xl px-[18px] py-4 ${t.bg} ${t.text}`}>
      <Icon aria-hidden size={24} weight="fill" className="mt-0.5 shrink-0" />
      <span className="flex-1">{children}</span>
      {action}
    </div>
  );
}

export function useToast() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 3200);
    return () => clearTimeout(t);
  }, [message]);

  return { message, show: setMessage };
}

export function Toast({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="animate-toast-up fixed bottom-7 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-full bg-zinc-950 px-[22px] py-[15px] font-bold whitespace-nowrap text-white"
    >
      <CheckCircle aria-hidden size={22} weight="fill" className="text-amber" />
      <span>{message}</span>
    </div>
  );
}

export function PanelTabs({
  items,
}: {
  items: { href: string; label: string; active?: boolean }[];
}) {
  return (
    <nav
      aria-label="Secciones"
      className="flex gap-1.5 overflow-x-auto border-b-2 border-zinc-300 [scrollbar-width:none]"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`-mb-0.5 border-b-4 px-3.5 py-3 font-bold whitespace-nowrap ${
            item.active
              ? "border-amber font-extrabold text-foreground"
              : "border-transparent text-zinc-600 hover:text-foreground"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
