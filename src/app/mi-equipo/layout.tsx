import Link from "next/link";
import { redirect } from "next/navigation";

import { signOut } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/server";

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
    <div className="min-h-screen bg-[var(--color-surface)]">
      <header className="flex items-center justify-between border-b border-black/10 bg-white px-6 py-4">
        <div>
          <p className="font-display text-lg text-[var(--color-forest)]">
            {team.name}
          </p>
          <p className="text-xs tracking-wide text-[var(--foreground)]/60 uppercase">
            Capitán
          </p>
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/mi-equipo">Resumen</Link>
          <Link href="/mi-equipo/jugadores">Jugadores</Link>
          <Link href="/mi-equipo/torneos">Torneos</Link>
          <form action={signOut}>
            <button type="submit" className="underline">
              Cerrar sesión
            </button>
          </form>
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">{children}</main>
    </div>
  );
}
