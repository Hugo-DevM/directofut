"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { fieldSchema, venueSchema } from "@/lib/validations/scheduling";

export type SchedulingFormState = { error: string } | null;

export async function createVenue(
  organizationId: string,
  _prevState: SchedulingFormState,
  formData: FormData,
): Promise<SchedulingFormState> {
  const parsed = venueSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("venues").insert({
    organization_id: organizationId,
    name: parsed.data.name,
    address: parsed.data.address ?? null,
  });

  if (error) {
    return { error: "No se pudo crear la instalación." };
  }

  revalidatePath("/dashboard/canchas");
  return null;
}

export async function createField(
  venueId: string,
  _prevState: SchedulingFormState,
  formData: FormData,
): Promise<SchedulingFormState> {
  const parsed = fieldSchema.safeParse({
    name: formData.get("name"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("fields").insert({
    venue_id: venueId,
    name: parsed.data.name,
  });

  if (error) {
    return { error: "No se pudo crear la cancha." };
  }

  revalidatePath("/dashboard/canchas");
  return null;
}
