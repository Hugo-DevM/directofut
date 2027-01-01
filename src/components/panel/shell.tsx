"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ComponentType } from "react";

import { Buildings, DotsThree, SignOut, X } from "@phosphor-icons/react/dist/ssr";

import { signOut } from "@/app/(auth)/actions";

import { TeamCrest } from "./crest";

type NavIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean; size?: number }>;
export type NavLink = { href: string; label: string; Icon: NavIcon };

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact || href === "/dashboard" || href === "/mi-equipo"
    ? pathname === href
    : pathname.startsWith(href);
}

function NavList({
  links,
  pathname,
  onNavigate,
}: {
  links: NavLink[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-0.5">
      {links.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 font-bold text-[#dcebe2] ${
              active ? "bg-white text-forest" : "hover:bg-[#15492e] hover:text-white"
            }`}
          >
            <Icon aria-hidden size={22} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function SignOutLink({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={
          className ??
          "flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 text-left font-bold text-[#dcebe2] hover:bg-[#15492e] hover:text-white"
        }
      >
        <SignOut aria-hidden size={22} />
        Salir
      </button>
    </form>
  );
}

export function PanelShell({
  brandName,
  brandRole,
  homeHref,
  mainLinks,
  secondaryGroup,
  footerLinks = [],
  mobileBottomLinks,
  mobileExtraLinks = [],
  children,
}: {
  brandName: string;
  brandRole: string;
  homeHref: string;
  mainLinks: NavLink[];
  secondaryGroup?: { label: string; links: NavLink[] };
  footerLinks?: NavLink[];
  mobileBottomLinks: NavLink[];
  mobileExtraLinks?: NavLink[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);
  const initial = brandName.charAt(0).toUpperCase() || "?";
  const hasMore = mobileExtraLinks.length > 0;

  return (
    <div className="[@media(min-width:901px)]:grid [@media(min-width:901px)]:min-h-screen [@media(min-width:901px)]:grid-cols-[252px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-5.5 bg-forest px-3.5 pt-6 pb-4.5 text-white [@media(min-width:901px)]:flex">
        <Link href={homeHref} className="font-display px-3 text-[29px] leading-none font-extrabold uppercase">
          directofut
        </Link>
        <div className="flex w-full items-center gap-3 rounded-[14px] bg-[#15492e] px-3 py-2.5">
          <TeamCrest initials={initial} background="#ffb224" color="#2b1800" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-extrabold">{brandName}</span>
            <span className="text-base text-[#b9d6c5]">{brandRole}</span>
          </span>
        </div>

        <NavList links={mainLinks} pathname={pathname} />
        {secondaryGroup ? (
          <div className="flex flex-col gap-0.5">
            <span className="px-3 pt-3.5 pb-1.5 text-base text-[#9cc3ae]">{secondaryGroup.label}</span>
            <NavList links={secondaryGroup.links} pathname={pathname} />
          </div>
        ) : null}

        <div className="mt-auto flex flex-col gap-0.5">
          <NavList links={footerLinks} pathname={pathname} />
          <SignOutLink />
        </div>
      </aside>

      <div className="[@media(min-width:901px)]:hidden">
        <div className="flex items-center justify-between gap-3 bg-forest px-4 py-3 text-white">
          <Link href={homeHref} className="font-display text-[25px] leading-none font-extrabold uppercase">
            directofut
          </Link>
          <span className="flex items-center gap-2">
            <span className="font-extrabold">{brandName}</span>
            <TeamCrest initials={initial} background="#ffb224" color="#2b1800" />
          </span>
        </div>
      </div>

      <main className="flex w-full min-w-0 max-w-[1240px] flex-col gap-6.5 px-4 py-5.5 [@media(min-width:901px)]:px-11 [@media(min-width:901px)]:py-9 [@media(max-width:900px)]:pb-[120px]">
        {children}
      </main>

      {sheetOpen && hasMore ? (
        <div className="fixed inset-x-0 bottom-[78px] z-[49] rounded-t-[20px] bg-forest p-3 text-white [@media(min-width:901px)]:hidden">
          <NavList
            links={[...mobileExtraLinks, ...footerLinks]}
            pathname={pathname}
            onNavigate={() => setSheetOpen(false)}
          />
          <SignOutLink />
        </div>
      ) : null}

      <nav
        aria-label="Panel, celular"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 bg-white px-2 pt-1.5 pb-2.5 shadow-[0_-1px_0_#dedee2] [@media(min-width:901px)]:hidden"
      >
        {mobileBottomLinks.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setSheetOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-base font-bold ${
                active ? "bg-[#d7efe0] text-forest" : "text-zinc-600"
              }`}
            >
              <Icon aria-hidden size={24} />
              {label}
            </Link>
          );
        })}
        {hasMore ? (
          <button
            type="button"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen((v) => !v)}
            className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-base font-bold text-zinc-600"
          >
            {sheetOpen ? <X aria-hidden size={24} /> : <DotsThree aria-hidden size={24} />}
            Más
          </button>
        ) : (
          <SignOutLink className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-base font-bold text-zinc-600" />
        )}
      </nav>
    </div>
  );
}

export { Buildings };
