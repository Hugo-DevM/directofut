"use client";

import { useState } from "react";
import Link from "next/link";
import { List, SignOut, X } from "@phosphor-icons/react/dist/ssr";

import { signOut } from "@/app/(auth)/actions";
import { roleLabel } from "@/lib/auth/roles";

const LINKS = [
  { href: "/dashboard", label: "Resumen" },
  { href: "/dashboard/temporadas", label: "Temporadas" },
  { href: "/dashboard/torneos", label: "Torneos" },
  { href: "/dashboard/canchas", label: "Canchas" },
  { href: "/dashboard/organizacion", label: "Organización" },
  { href: "/dashboard/miembros", label: "Miembros" },
];

export function DashboardNav({
  organizationName,
  role,
  isOwner,
}: {
  organizationName: string;
  role: string;
  isOwner: boolean;
}) {
  const [open, setOpen] = useState(false);
  const links = isOwner
    ? [...LINKS, { href: "/dashboard/auditoria", label: "Auditoría" }]
    : LINKS;

  return (
    <header className="relative border-b border-zinc-200 bg-white px-4 py-3 sm:px-6">
      <nav
        aria-label="Principal"
        className="flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="font-display text-xl leading-none font-extrabold tracking-tight text-forest uppercase"
          >
            directofut
          </Link>
          <span className="hidden rounded-full bg-surface px-3 py-1 text-xs font-semibold text-zinc-800 sm:inline-flex">
            {organizationName}
          </span>
          <span className="hidden rounded-full bg-forest px-3 py-1 text-xs font-semibold tracking-wide text-white uppercase sm:inline-flex">
            {roleLabel(role)}
          </span>
        </div>

        <div className="hidden items-center gap-x-6 text-sm font-semibold lg:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-grass">
              {link.label}
            </Link>
          ))}
          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-grass"
            >
              <SignOut aria-hidden weight="bold" size={16} />
              Salir
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="dashboard-menu-movil"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-zinc-950 lg:hidden"
        >
          {open ? (
            <X aria-hidden weight="bold" size={18} />
          ) : (
            <List aria-hidden weight="bold" size={18} />
          )}
        </button>
      </nav>

      <div className="mt-2 flex items-center gap-2 sm:hidden">
        <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-zinc-800">
          {organizationName}
        </span>
        <span className="rounded-full bg-forest px-3 py-1 text-xs font-semibold tracking-wide text-white uppercase">
          {roleLabel(role)}
        </span>
      </div>

      {open ? (
        <div
          id="dashboard-menu-movil"
          className="absolute inset-x-4 top-full z-20 mt-2 flex flex-col gap-1 rounded-2xl border border-zinc-200 bg-white p-3 shadow-xl lg:hidden"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-surface"
            >
              {link.label}
            </Link>
          ))}
          <form action={signOut}>
            <button
              type="submit"
              className="flex min-h-11 w-full items-center gap-1.5 rounded-lg px-3 text-left text-sm font-semibold text-zinc-600 hover:bg-surface"
            >
              <SignOut aria-hidden weight="bold" size={16} />
              Cerrar sesión
            </button>
          </form>
        </div>
      ) : null}
    </header>
  );
}
