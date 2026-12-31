import Link from "next/link";

import { BUTTON_PRIMARY, EmptyState, Panel, Pill } from "@/components/dashboard/ui";
import { statusLabel } from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function TorneosPage() {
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

  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("id, name, slug, status")
    .eq("organization_id", ownMembership.organization_id)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
          Torneos
        </h1>
        {canManage ? (
          <Link href="/dashboard/torneos/nuevo" className={BUTTON_PRIMARY}>
            Crear torneo
          </Link>
        ) : null}
      </div>

      {tournaments?.length === 0 ? (
        <EmptyState>Todavía no hay torneos.</EmptyState>
      ) : (
        <Panel className="p-0">
          <ul className="divide-y divide-zinc-100">
            {tournaments?.map((tournament) => (
              <li key={tournament.id}>
                <Link
                  href={`/dashboard/torneos/${tournament.slug}`}
                  className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-surface"
                >
                  <span className="font-semibold text-forest">{tournament.name}</span>
                  <Pill>{statusLabel(tournament.status)}</Pill>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
