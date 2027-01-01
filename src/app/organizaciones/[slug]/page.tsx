import Link from "next/link";
import { notFound } from "next/navigation";

import { CopyLinkButton } from "@/components/panel/copy-link-button";
import { TeamCrest } from "@/components/panel/crest";
import { EmptyVoid, PanelCard } from "@/components/panel/layout";
import { PublicNav } from "@/components/panel/public-nav";
import { StatusPill } from "@/components/panel/status-pill";
import { teamInitials } from "@/lib/panel/crest";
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
    .select("name, slug, status, sex, level, registration_fee")
    .eq("organization_id", organization.id)
    .neq("status", "borrador")
    .order("created_at", { ascending: false });

  const hasContact = Boolean(
    organization.contact_phone || organization.contact_email || organization.website_url,
  );

  return (
    <div className="min-h-screen bg-surface">
      <PublicNav />
      <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-6.5 px-4 py-7 sm:px-7.5 sm:py-8">
        <section className="relative overflow-hidden rounded-[20px] bg-forest px-[18px] pt-7 pb-9 text-white sm:px-10">
          <svg
            aria-hidden
            viewBox="0 0 1120 360"
            preserveAspectRatio="xMaxYMid slice"
            className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
            fill="none"
            stroke="#1f6340"
            strokeWidth={3}
          >
            <path d="M850 -20V380M1100 90H1000V270H1100M1100 20V340H640" />
            <circle cx={850} cy={180} r={84} />
          </svg>
          <div className="relative flex flex-wrap items-center gap-6 sm:gap-7.5">
            <TeamCrest
              size="xl"
              logoUrl={organization.logo_url}
              initials={teamInitials(organization.name)}
              background="#ffb224"
              color="#2b1800"
            />
            <div>
              <h1 className="text-[clamp(38px,8vw,104px)] leading-[0.95] font-extrabold uppercase">
                {organization.name}
              </h1>
              <p className="mt-2 text-[19px] text-[#d9eadf]">
                {organization.location ?? "Organiza torneos en Puerto Vallarta y Bahía de Banderas"}
              </p>
            </div>
          </div>
        </section>

        {organization.description ? <p className="text-lg text-zinc-700">{organization.description}</p> : null}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="order-2 flex flex-col gap-3 lg:order-1">
            <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">Torneos</h2>
            {!tournaments || tournaments.length === 0 ? (
              <EmptyVoid title="Sin torneos publicados todavía" />
            ) : (
              tournaments.map((tournament) => (
                <Link
                  key={tournament.slug}
                  href={`/torneos/${tournament.slug}`}
                  className="flex flex-wrap items-center gap-3.5 rounded-2xl bg-white p-6.5 transition-shadow hover:shadow-[inset_0_0_0_2px_#0b3a22] sm:flex-nowrap sm:gap-6"
                >
                  <TeamCrest
                    size="lg"
                    logoUrl={organization.logo_url}
                    initials={teamInitials(organization.name)}
                    background="#ffb224"
                    color="#2b1800"
                  />
                  <span className="min-w-[70%] flex-1">
                    <span className="font-display block text-[30px] leading-none font-extrabold uppercase">
                      {tournament.name}
                    </span>
                    <span className="mt-3 flex flex-wrap items-center gap-2">
                      <StatusPill tone={statusTone(tournament.status)}>{statusLabel(tournament.status)}</StatusPill>
                    </span>
                  </span>
                  <span className="flex w-full items-baseline gap-2.5 sm:block sm:w-auto sm:text-right">
                    {tournament.registration_fee ? (
                      <span className="font-mono text-[32px] font-semibold">${tournament.registration_fee}</span>
                    ) : (
                      <span className="font-mono text-[32px] font-semibold text-zinc-400">—</span>
                    )}
                    <br className="hidden sm:block" />
                    <span className="text-base text-zinc-500">por equipo</span>
                  </span>
                </Link>
              ))
            )}
          </div>

          <aside className="order-1 flex flex-col gap-4.5 lg:order-2">
            <PanelCard className="flex flex-col gap-3">
              <h2 className="text-[28px]">Contacto</h2>
              {hasContact ? (
                <ul className="flex flex-col gap-1 text-zinc-700">
                  {organization.contact_phone ? <li>Teléfono / WhatsApp: {organization.contact_phone}</li> : null}
                  {organization.contact_email ? <li>Correo: {organization.contact_email}</li> : null}
                  {organization.website_url ? (
                    <li>
                      <a
                        href={organization.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-grass underline underline-offset-4"
                      >
                        {organization.website_url}
                      </a>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <p className="text-zinc-600">{organization.name} todavía no publica teléfono ni correo.</p>
              )}
              <CopyLinkButton label="Compartir página" />
            </PanelCard>
          </aside>
        </div>
      </main>
    </div>
  );
}
