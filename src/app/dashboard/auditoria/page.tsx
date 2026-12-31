import { redirect } from "next/navigation";

import { EmptyState, PageHeading, Panel } from "@/components/dashboard/ui";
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
      <PageHeading
        title="Auditoría"
        description="Registro de operaciones administrativas sensibles: miembros removidos, pagos de inscripción y de arbitraje confirmados."
      />

      {(logs ?? []).length === 0 ? (
        <EmptyState>Sin operaciones registradas todavía.</EmptyState>
      ) : (
        <Panel className="p-0">
          <ul className="divide-y divide-zinc-100">
            {(logs ?? []).map((log) => {
              const author = log.profiles as unknown as AuthorRef;
              return (
                <li key={log.id} className="px-5 py-3 text-sm">
                  <p className="text-zinc-800">{log.summary}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {new Date(log.created_at).toLocaleString("es-MX")} —{" "}
                    {author?.full_name ?? "Sistema"}
                  </p>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
    </div>
  );
}
