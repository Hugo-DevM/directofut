import Link from "next/link";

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
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Torneos
        </h1>
        {canManage ? (
          <Link
            href="/dashboard/torneos/nuevo"
            className="rounded-full bg-[var(--color-amber)] px-5 py-2 text-sm font-medium text-[var(--color-amber-ink)]"
          >
            Crear torneo
          </Link>
        ) : null}
      </div>

      <ul className="flex flex-col gap-2">
        {tournaments?.map((tournament) => (
          <li key={tournament.id}>
            <Link
              href={`/dashboard/torneos/${tournament.slug}`}
              className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-3 hover:border-[var(--color-grass)]"
            >
              <span className="font-medium">{tournament.name}</span>
              <span className="text-sm text-[var(--foreground)]/60">
                {statusLabel(tournament.status)}
              </span>
            </Link>
          </li>
        ))}
        {tournaments?.length === 0 ? (
          <li className="text-sm text-[var(--foreground)]/60">
            Todavía no hay torneos.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
