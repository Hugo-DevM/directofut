import Link from "next/link";

import { Panel } from "@/components/dashboard/ui";
import { createClient } from "@/lib/supabase/server";

import { OrganizationProfileForm } from "./organization-profile-form";

export const instant = false;

export default async function OrganizacionPage() {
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

  const { data: organization } = await supabase
    .from("organizations")
    .select(
      "name, slug, description, location, contact_phone, contact_email, website_url, logo_url",
    )
    .eq("id", ownMembership.organization_id)
    .single();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
          Perfil público de la organización
        </h1>
        <p className="text-sm text-zinc-600">
          Esto es lo que ve cualquier visitante en{" "}
          <Link
            href={`/organizaciones/${organization?.slug}`}
            className="font-semibold text-grass underline underline-offset-4"
          >
            /organizaciones/{organization?.slug}
          </Link>
          .
        </p>
      </div>

      <Panel>
        {canManage ? (
          <OrganizationProfileForm
            organizationId={ownMembership.organization_id}
            description={organization?.description ?? null}
            location={organization?.location ?? null}
            contactPhone={organization?.contact_phone ?? null}
            contactEmail={organization?.contact_email ?? null}
            websiteUrl={organization?.website_url ?? null}
            logoUrl={organization?.logo_url ?? null}
          />
        ) : (
          <p className="text-sm text-zinc-600">
            Solo el dueño o un gestor puede editar el perfil público.
          </p>
        )}
      </Panel>
    </div>
  );
}
