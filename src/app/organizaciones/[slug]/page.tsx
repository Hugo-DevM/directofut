import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BackLink, EmptyState, Panel, Pill } from "@/components/dashboard/ui";
import { statusLabel, statusTone } from "@/lib/tournaments/labels";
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
      <div className="flex flex-col gap-3 rounded-2xl bg-forest px-6 py-6 text-white">
        <BackLink href="/torneos">Directorio de torneos</BackLink>
        <div className="flex items-center gap-4">
          {organization.logo_url ? (
            <Image
              src={organization.logo_url}
              alt={organization.name}
              width={64}
              height={64}
              unoptimized
              className="h-16 w-16 rounded-full border-2 border-white/30 object-cover"
            />
          ) : null}
          <h1 className="font-display text-[clamp(24px,3.6vw,34px)] leading-[0.95] font-extrabold tracking-[-0.02em] uppercase">
            {organization.name}
          </h1>
        </div>
        {organization.location ? (
          <p className="text-sm text-[#d9eadf]">{organization.location}</p>
        ) : null}
      </div>

      {organization.description ? (
        <p className="text-zinc-700">{organization.description}</p>
      ) : null}

      {organization.contact_phone ||
      organization.contact_email ||
      organization.website_url ? (
        <Panel className="bg-surface">
          <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
            Contacto
          </p>
          <ul className="mt-1 flex flex-col gap-1 text-sm text-zinc-700">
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
                  className="font-semibold text-grass underline underline-offset-4"
                >
                  {organization.website_url}
                </a>
              </li>
            ) : null}
          </ul>
        </Panel>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Torneos
        </h2>
        {(tournaments ?? []).length === 0 ? (
          <EmptyState>Sin torneos publicados todavía.</EmptyState>
        ) : (
          <Panel className="p-0">
            <ul className="divide-y divide-zinc-100">
              {(tournaments ?? []).map((tournament) => (
                <li key={tournament.slug}>
                  <Link
                    href={`/torneos/${tournament.slug}`}
                    className="flex items-center justify-between px-5 py-3 text-sm transition-colors hover:bg-surface"
                  >
                    <span className="font-semibold text-forest">{tournament.name}</span>
                    <Pill tone={statusTone(tournament.status)}>
                      {statusLabel(tournament.status)}
                    </Pill>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </section>
    </main>
  );
}
