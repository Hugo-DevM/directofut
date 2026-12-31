import { createClient } from "@/lib/supabase/server";

import { CreateSeasonForm } from "./create-season-form";

export const instant = false;

export default async function TemporadasPage() {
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

  const { data: seasons } = await supabase
    .from("seasons")
    .select("id, name, starts_on, ends_on")
    .eq("organization_id", ownMembership.organization_id)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Temporadas
        </h1>
        <ul className="mt-4 flex flex-col gap-2">
          {seasons?.map((season) => (
            <li
              key={season.id}
              className="rounded-lg border border-black/10 bg-white px-4 py-3"
            >
              <span className="font-medium">{season.name}</span>
              {season.starts_on || season.ends_on ? (
                <span className="ml-2 text-sm text-[var(--foreground)]/60">
                  {season.starts_on ?? "?"} – {season.ends_on ?? "?"}
                </span>
              ) : null}
            </li>
          ))}
          {seasons?.length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Todavía no hay temporadas.
            </li>
          ) : null}
        </ul>
      </section>

      {canManage ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Crear temporada
          </h2>
          <CreateSeasonForm organizationId={ownMembership.organization_id} />
        </section>
      ) : null}
    </div>
  );
}
