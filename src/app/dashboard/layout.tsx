import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { DashboardNav } from "./dashboard-nav";

export const instant = false;

export default async function DashboardLayout({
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

  const { data: membership } = await supabase
    .from("organization_members")
    .select("role, organizations(name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership) {
    redirect("/registro");
  }

  // El cliente sin tipos generados de la BD infiere las relaciones embebidas
  // como arreglo; en runtime, organization_members -> organizations es
  // *-a-uno y PostgREST sí entrega un objeto único.
  const organization = membership.organizations as unknown as {
    name: string;
  } | null;

  return (
    <div className="min-h-screen bg-surface">
      <DashboardNav
        organizationName={organization?.name ?? ""}
        role={membership.role}
        isOwner={membership.role === "owner"}
      />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
