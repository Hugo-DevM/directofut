"use client";

import { House, MagnifyingGlass, Trophy, Users } from "@phosphor-icons/react/dist/ssr";

import { PanelShell, type NavLink } from "@/components/panel/shell";

const MAIN_LINKS: NavLink[] = [
  { href: "/mi-equipo", label: "Resumen", Icon: House },
  { href: "/mi-equipo/jugadores", label: "Jugadores", Icon: Users },
  { href: "/mi-equipo/torneos", label: "Torneos", Icon: Trophy },
];

const FOOTER_LINKS: NavLink[] = [
  { href: "/torneos", label: "Buscar torneos", Icon: MagnifyingGlass },
];

export function MiEquipoShell({
  teamName,
  children,
}: {
  teamName: string;
  children: React.ReactNode;
}) {
  return (
    <PanelShell
      brandName={teamName}
      brandRole="Capitán"
      homeHref="/mi-equipo"
      mainLinks={MAIN_LINKS}
      footerLinks={FOOTER_LINKS}
      mobileBottomLinks={MAIN_LINKS}
    >
      {children}
    </PanelShell>
  );
}
