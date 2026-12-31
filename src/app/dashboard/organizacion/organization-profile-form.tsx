"use client";

import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";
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
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
          Descripción
        </span>
        <textarea
          name="description"
          rows={3}
          defaultValue={description ?? ""}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus-visible:border-grass"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          name="location"
          label="Ubicación"
          required={false}
          defaultValue={location ?? undefined}
        />
        <FormField
          name="contactPhone"
          label="Teléfono / WhatsApp de contacto"
          required={false}
          defaultValue={contactPhone ?? undefined}
        />
        <FormField
          name="contactEmail"
          label="Correo de contacto"
          type="email"
          required={false}
          defaultValue={contactEmail ?? undefined}
        />
        <FormField
          name="websiteUrl"
          label="Sitio web"
          required={false}
          defaultValue={websiteUrl ?? undefined}
        />
        <FormField
          name="logoUrl"
          label="URL del logo"
          required={false}
          defaultValue={logoUrl ?? undefined}
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className={`self-start ${BUTTON_PRIMARY}`}
      >
        {isPending ? "Guardando..." : "Guardar cambios"}
      </button>

      {state?.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
