import { FIELD_TYPE_LABELS } from "@/lib/scheduling/labels";
import { createClient } from "@/lib/supabase/server";

import { CreateFieldForm } from "./create-field-form";
import { EditFieldForm } from "./edit-field-form";

export const instant = false;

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

  const { data: fields } = await supabase
    .from("fields")
    .select("id, name, field_type")
    .eq("organization_id", ownMembership.organization_id)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Canchas
        </h1>
        <ul className="mt-4 flex flex-col gap-3">
          {fields?.map((field) => (
            <li
              key={field.id}
              className="flex flex-col gap-2 rounded-lg border border-black/10 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">{field.name}</p>
                <p className="text-sm text-[var(--foreground)]/60">
                  {field.field_type
                    ? FIELD_TYPE_LABELS[
                        field.field_type as keyof typeof FIELD_TYPE_LABELS
                      ]
                    : "Sin formato definido"}
                </p>
              </div>
              {canManage ? (
                <EditFieldForm
                  fieldId={field.id}
                  name={field.name}
                  fieldType={field.field_type}
                />
              ) : null}
            </li>
          ))}
          {fields?.length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Todavía no hay canchas registradas.
            </li>
          ) : null}
        </ul>
      </section>

      {canManage ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Agregar cancha
          </h2>
          <CreateFieldForm organizationId={ownMembership.organization_id} />
        </section>
      ) : null}
    </div>
  );
}
