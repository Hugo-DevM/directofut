import { EmptyState, PageHeading, Panel } from "@/components/dashboard/ui";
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
      <PageHeading title="Temporadas" />

      {seasons?.length === 0 ? (
        <EmptyState>Todavía no hay temporadas.</EmptyState>
      ) : (
        <Panel className="p-0">
          <ul className="divide-y divide-zinc-100">
            {seasons?.map((season) => (
              <li key={season.id} className="px-5 py-3">
                <span className="font-semibold text-forest">{season.name}</span>
                {season.starts_on || season.ends_on ? (
                  <span className="ml-2 font-mono text-sm text-zinc-500">
                    {season.starts_on ?? "?"} – {season.ends_on ?? "?"}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {canManage ? (
        <Panel className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
            Crear temporada
          </h2>
          <CreateSeasonForm organizationId={ownMembership.organization_id} />
        </Panel>
      ) : null}
    </div>
  );
}
