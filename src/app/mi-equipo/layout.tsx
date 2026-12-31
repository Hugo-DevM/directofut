import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { MiEquipoNav } from "./mi-equipo-nav";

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
      <MiEquipoNav teamName={team.name} />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
