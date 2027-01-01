"use client";

import {
  Buildings,
  CalendarBlank,
  ClipboardText,
  House,
  SoccerBall,
  Trophy,
  Users,
} from "@phosphor-icons/react/dist/ssr";

import { PanelShell, type NavLink } from "@/components/panel/shell";
import { roleLabel } from "@/lib/auth/roles";

const MAIN_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Resumen", Icon: House },
  { href: "/dashboard/torneos", label: "Torneos", Icon: Trophy },
  { href: "/dashboard/temporadas", label: "Temporadas", Icon: CalendarBlank },
  { href: "/dashboard/canchas", label: "Canchas", Icon: SoccerBall },
];

const ORG_LINKS: NavLink[] = [
  { href: "/dashboard/organizacion", label: "Perfil público", Icon: Buildings },
  { href: "/dashboard/miembros", label: "Miembros", Icon: Users },
];

const AUDIT_LINK: NavLink = { href: "/dashboard/auditoria", label: "Auditoría", Icon: ClipboardText };

export function DashboardShell({
  organizationName,
  organizationSlug,
  role,
  isOwner,
  children,
}: {
  organizationName: string;
  organizationSlug: string | null;
  role: string;
  isOwner: boolean;
  children: React.ReactNode;
}) {
  const orgLinks = isOwner ? [...ORG_LINKS, AUDIT_LINK] : ORG_LINKS;
  const footerLinks: NavLink[] = organizationSlug
    ? [{ href: `/organizaciones/${organizationSlug}`, label: "Ver mi página", Icon: Buildings }]
    : [];

  return (
    <PanelShell
      brandName={organizationName}
      brandRole={roleLabel(role)}
      homeHref="/dashboard"
      mainLinks={MAIN_LINKS}
      secondaryGroup={{ label: "Organización", links: orgLinks }}
      footerLinks={footerLinks}
      mobileBottomLinks={[MAIN_LINKS[0], MAIN_LINKS[1], MAIN_LINKS[3]]}
      mobileExtraLinks={[MAIN_LINKS[2], ...orgLinks]}
    >
      {children}
    </PanelShell>
  );
}
