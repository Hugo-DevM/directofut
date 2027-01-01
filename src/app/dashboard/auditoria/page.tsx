import { redirect } from "next/navigation";

import { EmptyVoid, PanelCard, PanelPageHeading } from "@/components/panel/layout";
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

  const groups = new Map<string, { summary: string; created_at: string; author: string }[]>();
  for (const log of logs ?? []) {
    const day = new Date(log.created_at).toLocaleDateString("es-MX", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push({
      summary: log.summary,
      created_at: log.created_at,
      author: (log.profiles as unknown as AuthorRef)?.full_name ?? "Sistema",
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <PanelPageHeading
        title="Auditoría"
        description="Registro de operaciones administrativas sensibles: miembros removidos, pagos de inscripción y de arbitraje confirmados."
      />

      {groups.size === 0 ? (
        <EmptyVoid title="Sin operaciones registradas todavía" />
      ) : (
        <div className="flex flex-col gap-6">
          {Array.from(groups.entries()).map(([day, entries]) => (
            <section key={day} className="flex flex-col gap-3">
              <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] uppercase">{day}</h2>
              <PanelCard className="p-0">
                <ul className="divide-y divide-zinc-200">
                  {entries.map((log, index) => (
                    <li key={index} className="px-6 py-3">
                      <p>{log.summary}</p>
                      <p className="mt-1 text-zinc-600">
                        {new Date(log.created_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}{" "}
                        — {log.author}
                      </p>
                    </li>
                  ))}
                </ul>
              </PanelCard>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
