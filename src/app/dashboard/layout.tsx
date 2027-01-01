import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { DashboardShell } from "./dashboard-shell";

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
    .select("role, organizations(name, slug)")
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
    slug: string;
  } | null;

  return (
    <div className="min-h-screen bg-surface">
      <DashboardShell
        organizationName={organization?.name ?? ""}
        organizationSlug={organization?.slug ?? null}
        role={membership.role}
        isOwner={membership.role === "owner"}
      >
        {children}
      </DashboardShell>
    </div>
  );
}
