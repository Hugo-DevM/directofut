"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { fieldSchema } from "@/lib/validations/scheduling";

export type SchedulingFormState = { error: string } | null;

function parseFieldFormData(formData: FormData) {
  return fieldSchema.safeParse({
    name: formData.get("name"),
    fieldType: formData.get("fieldType"),
  });
}

export async function createField(
  organizationId: string,
  _prevState: SchedulingFormState,
  formData: FormData,
): Promise<SchedulingFormState> {
  const parsed = parseFieldFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("fields").insert({
    organization_id: organizationId,
    name: parsed.data.name,
    field_type: parsed.data.fieldType,
  });

  if (error) {
    return { error: "No se pudo crear la cancha." };
  }

  revalidatePath("/dashboard/canchas");
  return null;
}

export async function updateField(
  fieldId: string,
  _prevState: SchedulingFormState,
  formData: FormData,
): Promise<SchedulingFormState> {
  const parsed = parseFieldFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("fields")
    .update({ name: parsed.data.name, field_type: parsed.data.fieldType })
    .eq("id", fieldId);

  if (error) {
    return { error: "No se pudo actualizar la cancha." };
  }

  revalidatePath("/dashboard/canchas");
  return null;
}
