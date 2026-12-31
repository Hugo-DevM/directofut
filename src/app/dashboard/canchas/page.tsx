import { EmptyState, Panel, PageHeading, Pill } from "@/components/dashboard/ui";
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
    <div className="flex flex-col gap-8">
      <PageHeading title="Canchas" />

      {fields?.length === 0 ? (
        <EmptyState>Todavía no hay canchas registradas.</EmptyState>
      ) : (
        <Panel className="p-0">
          <ul className="divide-y divide-zinc-100">
            {fields?.map((field) => (
              <li
                key={field.id}
                className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-forest">{field.name}</span>
                  {field.field_type ? (
                    <Pill tone="amber">
                      {FIELD_TYPE_LABELS[field.field_type as keyof typeof FIELD_TYPE_LABELS]}
                    </Pill>
                  ) : (
                    <Pill>Sin formato</Pill>
                  )}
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
          </ul>
        </Panel>
      )}

      {canManage ? (
        <Panel className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
            Agregar cancha
          </h2>
          <CreateFieldForm organizationId={ownMembership.organization_id} />
        </Panel>
      ) : null}
    </div>
  );
}
