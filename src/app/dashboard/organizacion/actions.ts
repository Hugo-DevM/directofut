"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { organizationProfileSchema } from "@/lib/validations/organization";

export type OrganizationProfileFormState = { error: string } | null;

export async function updateOrganizationProfile(
  organizationId: string,
  _prevState: OrganizationProfileFormState,
  formData: FormData,
): Promise<OrganizationProfileFormState> {
  const parsed = organizationProfileSchema.safeParse({
    description: formData.get("description"),
    location: formData.get("location"),
    contactPhone: formData.get("contactPhone"),
    contactEmail: formData.get("contactEmail"),
    websiteUrl: formData.get("websiteUrl"),
    logoUrl: formData.get("logoUrl"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const d = parsed.data;

  // La RLS de organizations exige ser owner/manager de organizationId; si
  // quien llama no lo es, este update no afecta ninguna fila.
  const { error } = await supabase
    .from("organizations")
    .update({
      description: d.description ?? null,
      location: d.location ?? null,
      contact_phone: d.contactPhone ?? null,
      contact_email: d.contactEmail ?? null,
      website_url: d.websiteUrl ?? null,
      logo_url: d.logoUrl ?? null,
    })
    .eq("id", organizationId);

  if (error) {
    return { error: "No se pudo actualizar el perfil de la organización." };
  }

  revalidatePath("/dashboard/organizacion");
  return null;
}
