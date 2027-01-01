import { notFound, redirect } from "next/navigation";

import { BUTTON_GHOST_SM } from "@/components/dashboard/ui";
import { TeamCrest } from "@/components/panel/crest";
import { EmptyVoid, PanelCard, PanelPageHeading } from "@/components/panel/layout";
import { StatusPill } from "@/components/panel/status-pill";
import { registrationStatusLabel, registrationStatusTone } from "@/lib/registrations/labels";
import { teamColors, teamInitials } from "@/lib/panel/crest";
import { createClient } from "@/lib/supabase/server";

import { TournamentTabs } from "../tournament-tabs";
import { reviewRegistration } from "./actions";
import { ConfirmPaymentForm } from "./confirm-payment-form";
import { RejectRegistrationForm } from "./reject-registration-form";

export const instant = false;

type TeamRef = { name: string } | null;

export default async function InscripcionesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, name, organization_id, registration_fee")
    .eq("slug", slug)
    .maybeSingle();

  if (!tournament) {
    notFound();
  }

  const { data: ownMembership } = await supabase
    .from("organization_members")
    .select("role")
    .eq("user_id", user!.id)
    .eq("organization_id", tournament.organization_id)
    .maybeSingle();

  const canManage =
    ownMembership?.role === "owner" || ownMembership?.role === "manager";

  if (!canManage) {
    redirect(`/dashboard/torneos/${slug}`);
  }

  const { data: registrations } = await supabase
    .from("team_tournament_registrations")
    .select("id, status, teams(name)")
    .eq("tournament_id", tournament.id)
    .order("requested_at", { ascending: false });

  const hasFee = Boolean(tournament.registration_fee);

  return (
    <div className="flex flex-col gap-6">
      <PanelPageHeading eyebrow={tournament.name} title="Inscripciones" />

      <TournamentTabs slug={slug} active="inscripciones" />

      {!registrations || registrations.length === 0 ? (
        <EmptyVoid
          title="Todavía no hay solicitudes"
          description="Comparte el enlace del torneo con los capitanes para que inscriban a sus equipos."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {registrations.map((registration) => {
            const team = registration.teams as unknown as TeamRef;
            const name = team?.name ?? "Equipo sin nombre";

            return (
              <PanelCard key={registration.id} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3 font-extrabold">
                    <TeamCrest initials={teamInitials(name)} {...teamColors(name)} />
                    {name}
                  </span>
                  <StatusPill tone={registrationStatusTone(registration.status)}>
                    {registrationStatusLabel(registration.status)}
                  </StatusPill>
                </div>

                {registration.status === "pendiente" ? (
                  <div className="flex flex-wrap items-start gap-2 border-t border-zinc-200 pt-3">
                    <form
                      action={reviewRegistration.bind(
                        null,
                        registration.id,
                        slug,
                        "aprobada",
                        hasFee,
                      )}
                    >
                      <button type="submit" className={BUTTON_GHOST_SM}>
                        Aprobar
                      </button>
                    </form>
                    <RejectRegistrationForm registrationId={registration.id} slug={slug} />
                  </div>
                ) : null}

                {registration.status === "pendiente_pago" ? (
                  <ConfirmPaymentForm
                    registrationId={registration.id}
                    slug={slug}
                    defaultAmount={tournament.registration_fee ?? undefined}
                  />
                ) : null}
              </PanelCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
