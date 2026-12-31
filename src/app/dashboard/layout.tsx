import Link from "next/link";
import { redirect } from "next/navigation";

import { signOut } from "@/app/(auth)/actions";
import { roleLabel } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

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
    <div className="min-h-screen bg-[var(--color-surface)]">
      <header className="flex flex-col gap-3 border-b border-black/10 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-lg text-[var(--color-forest)]">
            {organization?.name}
          </p>
          <p className="text-xs tracking-wide text-[var(--foreground)]/60 uppercase">
            {roleLabel(membership.role)}
          </p>
        </div>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link href="/dashboard">Resumen</Link>
          <Link href="/dashboard/temporadas">Temporadas</Link>
          <Link href="/dashboard/torneos">Torneos</Link>
          <Link href="/dashboard/canchas">Canchas</Link>
          <Link href="/dashboard/organizacion">Organización</Link>
          <Link href="/dashboard/miembros">Miembros</Link>
          {membership.role === "owner" ? (
            <Link href="/dashboard/auditoria">Auditoría</Link>
          ) : null}
          <form action={signOut}>
            <button type="submit" className="underline">
              Cerrar sesión
            </button>
          </form>
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
