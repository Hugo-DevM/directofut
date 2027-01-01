import { EmptyVoid, PanelCard, PanelPageHeading } from "@/components/panel/layout";
import { createClient } from "@/lib/supabase/server";

import { CreateSeasonForm } from "./create-season-form";

export const instant = false;

export default async function TemporadasPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: ownMembership } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", user!.id)
    .limit(1)
    .maybeSingle();

  if (!ownMembership) {
    return null;
  }

  const canManage =
    ownMembership.role === "owner" || ownMembership.role === "manager";

  const { data: seasons } = await supabase
    .from("seasons")
    .select("id, name, starts_on, ends_on")
    .eq("organization_id", ownMembership.organization_id)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-8">
      <PanelPageHeading title="Temporadas" />

      {!seasons || seasons.length === 0 ? (
        <EmptyVoid title="Todavía no hay temporadas" />
      ) : (
        <PanelCard className="p-0">
          <ul className="divide-y divide-zinc-200">
            {seasons.map((season) => (
              <li key={season.id} className="px-6 py-3">
                <span className="font-extrabold">{season.name}</span>
                {season.starts_on || season.ends_on ? (
                  <span className="ml-2 font-mono text-zinc-600">
                    {season.starts_on ?? "?"} – {season.ends_on ?? "?"}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </PanelCard>
      )}

      {canManage ? (
        <PanelCard className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">Crear temporada</h2>
          <CreateSeasonForm organizationId={ownMembership.organization_id} />
        </PanelCard>
      ) : null}
    </div>
  );
}
