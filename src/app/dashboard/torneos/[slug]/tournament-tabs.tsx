import { PanelTabs } from "@/components/panel/layout";

const TABS = [
  { key: "detalle", label: "Detalle", path: "" },
  { key: "inscripciones", label: "Inscripciones", path: "/inscripciones" },
  { key: "jornadas", label: "Jornadas", path: "/jornadas" },
  { key: "tabla", label: "Tabla", path: "/tabla" },
  { key: "arbitraje", label: "Arbitraje", path: "/arbitraje" },
] as const;

export function TournamentTabs({
  slug,
  active,
}: {
  slug: string;
  active: (typeof TABS)[number]["key"];
}) {
  return (
    <PanelTabs
      items={TABS.map((tab) => ({
        href: `/dashboard/torneos/${slug}${tab.path}`,
        label: tab.label,
        active: tab.key === active,
      }))}
    />
  );
}
