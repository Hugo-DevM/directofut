import Link from "next/link";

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
    <div className="-mx-1 flex gap-1 overflow-x-auto border-b border-zinc-200 px-1">
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={`/dashboard/torneos/${slug}${tab.path}`}
            className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
              isActive
                ? "border-amber text-forest"
                : "border-transparent text-zinc-500 hover:text-forest"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
