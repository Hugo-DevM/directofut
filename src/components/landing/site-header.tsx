"use client";

import { useState } from "react";
import { ArrowRight, List, X } from "@phosphor-icons/react/dist/ssr";

const NAV_LINKS = [
  { href: "#partidos", label: "Partidos" },
  { href: "#jugadores", label: "Jugadores" },
  { href: "#roles", label: "Quién entra" },
  { href: "#precio", label: "Precio" },
];

export function CtaButton({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={`cta inline-flex min-h-[50px] items-center gap-3 rounded-full bg-zinc-950 px-6 font-bold text-white transition-colors ${className}`}
    >
      {children}
      <ArrowRight aria-hidden weight="bold" size={18} />
    </a>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <nav aria-label="Principal" className="relative flex items-center justify-between gap-x-7">
      <div className="flex items-center gap-4">
        <a
          href="#inicio"
          className="font-display text-[28px] leading-none font-extrabold tracking-tight text-zinc-950 uppercase"
        >
          directofut
        </a>
        <span className="rounded-full bg-surface px-3.5 py-1.5 text-base font-semibold text-zinc-950">
          Fase piloto
        </span>
      </div>

      <div className="hidden items-center gap-x-7 gap-y-2 font-semibold lg:flex">
        {NAV_LINKS.map((link) => (
          <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center">
            {link.label}
          </a>
        ))}
      </div>
      <div className="hidden lg:block">
        <CtaButton href="#precio">Registrar mi liga</CtaButton>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="menu-movil"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-zinc-950 lg:hidden"
      >
        {open ? <X aria-hidden weight="bold" size={20} /> : <List aria-hidden weight="bold" size={20} />}
      </button>

      {open && (
        <div
          id="menu-movil"
          className="absolute inset-x-0 top-full z-20 mt-3 flex flex-col gap-1 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl lg:hidden"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-lg px-3 font-semibold"
            >
              {link.label}
            </a>
          ))}
          <CtaButton href="#precio" className="mt-2 justify-center">
            Registrar mi liga
          </CtaButton>
        </div>
      )}
    </nav>
  );
}
