"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { createSeasonSchema } from "@/lib/validations/tournament";

export type CreateSeasonState = { error: string } | null;

export async function createSeason(
  organizationId: string,
  _prevState: CreateSeasonState,
  formData: FormData,
): Promise<CreateSeasonState> {
  const parsed = createSeasonSchema.safeParse({
    name: formData.get("name"),
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  // La RLS de seasons exige ser owner/manager de organizationId; si quien
  // llama no lo es, este insert falla, no solo se oculta el formulario.
  const { error } = await supabase.from("seasons").insert({
    organization_id: organizationId,
    name: parsed.data.name,
    starts_on: parsed.data.startsOn ?? null,
    ends_on: parsed.data.endsOn ?? null,
  });

  if (error) {
    return { error: "No se pudo crear la temporada." };
  }

  revalidatePath("/dashboard/temporadas");
  return null;
}
