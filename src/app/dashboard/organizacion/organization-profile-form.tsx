"use client";

import { useActionState } from "react";

import { TextareaField, TextField } from "@/components/panel/fields";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";

import { updateOrganizationProfile } from "./actions";

export function OrganizationProfileForm({
  organizationId,
  description,
  location,
  contactPhone,
  contactEmail,
  websiteUrl,
  logoUrl,
}: {
  organizationId: string;
  description: string | null;
  location: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  websiteUrl: string | null;
  logoUrl: string | null;
}) {
  const boundAction = updateOrganizationProfile.bind(null, organizationId);
  const [state, formAction, isPending] = useActionState(boundAction, null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <TextareaField name="description" label="Descripción" defaultValue={description ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="location" label="Ubicación" defaultValue={location ?? undefined} />
        <TextField
          name="contactPhone"
          label="Teléfono / WhatsApp de contacto"
          defaultValue={contactPhone ?? undefined}
        />
        <TextField
          name="contactEmail"
          label="Correo de contacto"
          type="email"
          defaultValue={contactEmail ?? undefined}
        />
        <TextField name="websiteUrl" label="Sitio web" defaultValue={websiteUrl ?? undefined} />
        <TextField name="logoUrl" label="URL del logo" defaultValue={logoUrl ?? undefined} />
      </div>

      <button type="submit" disabled={isPending} className={`self-start ${BUTTON_PRIMARY}`}>
        {isPending ? "Guardando..." : "Guardar cambios"}
      </button>

      {state?.error ? (
        <p role="alert" className="font-bold text-[#b42318]">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
