import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export const instant = false;

type AuthorRef = { full_name: string } | null;

export default async function AuditoriaPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", user!.id)
    .limit(1)
    .maybeSingle();

  if (!membership) {
    return null;
  }

  if (membership.role !== "owner") {
    redirect("/dashboard");
  }

  const { data: logs } = await supabase
    .from("audit_logs")
    .select("id, summary, created_at, profiles(full_name)")
    .eq("organization_id", membership.organization_id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Auditoría
        </h1>
        <p className="text-sm text-[var(--foreground)]/60">
          Registro de operaciones administrativas sensibles: miembros
          removidos, pagos de inscripción y de arbitraje confirmados.
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {(logs ?? []).map((log) => {
          const author = log.profiles as unknown as AuthorRef;
          return (
            <li
              key={log.id}
              className="rounded-lg border border-black/10 bg-white px-4 py-3 text-sm"
            >
              <p>{log.summary}</p>
              <p className="mt-1 text-xs text-[var(--foreground)]/60">
                {new Date(log.created_at).toLocaleString("es-MX")} —{" "}
                {author?.full_name ?? "Sistema"}
              </p>
            </li>
          );
        })}
        {(logs ?? []).length === 0 ? (
          <li className="text-sm text-[var(--foreground)]/60">
            Sin operaciones registradas todavía.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
