import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { statusLabel } from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function OrganizacionPublicaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: organization } = await supabase
    .from("organizations")
    .select(
      "id, name, description, location, contact_phone, contact_email, website_url, logo_url",
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!organization) {
    notFound();
  }

  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("name, slug, status")
    .eq("organization_id", organization.id)
    .neq("status", "borrador")
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-16">
      <div>
        <Link href="/torneos" className="text-sm underline">
          ← Directorio de torneos
        </Link>
        <div className="mt-2 flex items-center gap-4">
          {organization.logo_url ? (
            <Image
              src={organization.logo_url}
              alt={organization.name}
              width={64}
              height={64}
              unoptimized
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : null}
          <h1 className="font-display text-3xl text-[var(--color-forest)]">
            {organization.name}
          </h1>
        </div>
        {organization.location ? (
          <p className="mt-1 text-[var(--foreground)]/70">
            {organization.location}
          </p>
        ) : null}
      </div>

      {organization.description ? (
        <p className="text-[var(--foreground)]/80">{organization.description}</p>
      ) : null}

      {organization.contact_phone ||
      organization.contact_email ||
      organization.website_url ? (
        <div className="rounded-xl border border-black/10 bg-[var(--color-surface)] p-4 text-sm">
          <p className="font-medium">Contacto</p>
          <ul className="mt-1 flex flex-col gap-1 text-[var(--foreground)]/80">
            {organization.contact_phone ? (
              <li>Teléfono / WhatsApp: {organization.contact_phone}</li>
            ) : null}
            {organization.contact_email ? (
              <li>Correo: {organization.contact_email}</li>
            ) : null}
            {organization.website_url ? (
              <li>
                <a
                  href={organization.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {organization.website_url}
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl text-[var(--color-forest)]">
          Torneos
        </h2>
        {(tournaments ?? []).length === 0 ? (
          <p className="text-sm text-[var(--foreground)]/60">
            Sin torneos publicados todavía.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {(tournaments ?? []).map((tournament) => (
              <li
                key={tournament.slug}
                className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-3 text-sm"
              >
                <Link
                  href={`/torneos/${tournament.slug}`}
                  className="font-medium underline"
                >
                  {tournament.name}
                </Link>
                <span className="text-[var(--foreground)]/60">
                  {statusLabel(tournament.status)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
