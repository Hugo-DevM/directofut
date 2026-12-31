import { createClient } from "@/lib/supabase/server";

import { CreateFieldForm } from "./create-field-form";
import { CreateVenueForm } from "./create-venue-form";

export const instant = false;

type FieldRow = { id: string; name: string };

export default async function CanchasPage() {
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

  const { data: venues } = await supabase
    .from("venues")
    .select("id, name, address, fields(id, name)")
    .eq("organization_id", ownMembership.organization_id)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Canchas
        </h1>
        <ul className="mt-4 flex flex-col gap-4">
          {venues?.map((venue) => {
            const fields = (venue.fields ?? []) as FieldRow[];
            return (
              <li
                key={venue.id}
                className="rounded-lg border border-black/10 bg-white px-4 py-3"
              >
                <p className="font-medium">{venue.name}</p>
                {venue.address ? (
                  <p className="text-sm text-[var(--foreground)]/60">
                    {venue.address}
                  </p>
                ) : null}
                <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                  {fields.map((field) => (
                    <li
                      key={field.id}
                      className="rounded-full bg-[var(--color-surface)] px-3 py-1"
                    >
                      {field.name}
                    </li>
                  ))}
                </ul>
                {canManage ? (
                  <div className="mt-3">
                    <CreateFieldForm venueId={venue.id} />
                  </div>
                ) : null}
              </li>
            );
          })}
          {venues?.length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Todavía no hay instalaciones registradas.
            </li>
          ) : null}
        </ul>
      </section>

      {canManage ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Crear instalación
          </h2>
          <CreateVenueForm organizationId={ownMembership.organization_id} />
        </section>
      ) : null}
    </div>
  );
}
