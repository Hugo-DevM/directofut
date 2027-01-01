import { redirect } from "next/navigation";

import { PanelCard, PanelPageHeading } from "@/components/panel/layout";
import { createClient } from "@/lib/supabase/server";

import { createTournament } from "../actions";
import { TournamentForm } from "../tournament-form";

export const instant = false;

export default async function NuevoTorneoPage() {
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

  if (!canManage) {
    redirect("/dashboard/torneos");
  }

  const { data: seasons } = await supabase
    .from("seasons")
    .select("id, name")
    .eq("organization_id", ownMembership.organization_id)
    .order("created_at", { ascending: false });

  const boundAction = createTournament.bind(
    null,
    ownMembership.organization_id,
  );

  return (
    <div className="flex flex-col gap-6">
      <PanelPageHeading title="Crear torneo" />
      <PanelCard>
        <TournamentForm
          action={boundAction}
          seasons={seasons ?? []}
          submitLabel="Crear torneo"
        />
      </PanelCard>
    </div>
  );
}
