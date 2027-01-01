import Link from "next/link";

import { BUTTON_PRIMARY } from "@/components/dashboard/ui";
import { PanelPageHeading } from "@/components/panel/layout";
import { createClient } from "@/lib/supabase/server";

import { TournamentsList } from "./tournaments-list";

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
      <PanelPageHeading
        title="Torneos"
        actions={
          canManage ? (
            <Link href="/dashboard/torneos/nuevo" className={BUTTON_PRIMARY}>
              Crear torneo
            </Link>
          ) : null
        }
      />

      <TournamentsList tournaments={tournaments ?? []} canManage={canManage} />
    </div>
  );
}
