import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { MiEquipoShell } from "./mi-equipo-shell";

export const instant = false;

export default async function MiEquipoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: team } = await supabase
    .from("teams")
    .select("name")
    .eq("captain_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!team) {
    redirect("/registro/equipo");
  }

  return (
    <div className="min-h-screen bg-surface">
      <MiEquipoShell teamName={team.name}>{children}</MiEquipoShell>
    </div>
  );
}
