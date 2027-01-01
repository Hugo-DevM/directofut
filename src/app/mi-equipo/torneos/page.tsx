import Link from "next/link";

import { TeamCrest } from "@/components/panel/crest";
import { EmptyVoid, PanelCard, PanelPageHeading } from "@/components/panel/layout";
import { teamColors, teamInitials } from "@/lib/panel/crest";
import {
  ACTIVE_REGISTRATION_STATUSES,
  registrationMessage,
  registrationStatusLabel,
} from "@/lib/registrations/labels";
import { canRequestRegistration } from "@/lib/validations/registration";
import { createClient } from "@/lib/supabase/server";

import { cancelRegistration } from "./actions";
import { OpenTournamentCard } from "./open-tournament-card";
import { RequestRegistrationButton } from "./request-registration-button";
import { RegistrationSteps } from "./registration-steps";

export const instant = false;

type TournamentRef = {
  name: string;
  slug: string;
  status: string;
  registration_fee: number | null;
  organizations: { name: string } | null;
} | null;

export default async function MiEquipoTorneosPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: team } = await supabase
    .from("teams")
    .select("id, name")
    .eq("captain_id", user!.id)
    .limit(1)
    .maybeSingle();

  if (!team) {
    return null;
  }

  const [{ data: myRegistrations }, { data: openTournaments }, { data: activeMembers }] =
    await Promise.all([
      supabase
        .from("team_tournament_registrations")
        .select(
          "id, status, tournament_id, notes, tournaments(name, slug, status, registration_fee, organizations(name))",
        )
        .eq("team_id", team.id)
        .neq("status", "cancelada")
        .order("requested_at", { ascending: false }),
      supabase
        .from("tournaments")
        .select("id, name, slug, status, registration_fee, organizations(name)")
        .in("status", ["inscripciones_abiertas", "en_curso"])
        .order("created_at", { ascending: false }),
      supabase
        .from("team_members")
        .select("jersey_number")
        .eq("team_id", team.id)
        .eq("status", "activo"),
    ]);

  const activePlayerCount = activeMembers?.length ?? 0;
  const numberCounts = new Map<number, number>();
  for (const member of activeMembers ?? []) {
    if (member.jersey_number === null) continue;
    numberCounts.set(member.jersey_number, (numberCounts.get(member.jersey_number) ?? 0) + 1);
  }
  const hasDuplicateNumber = Array.from(numberCounts.values()).some((count) => count > 1);

  const registeredActiveTournamentIds = new Set(
    (myRegistrations ?? [])
      .filter((r) => ACTIVE_REGISTRATION_STATUSES.includes(r.status))
      .map((r) => r.tournament_id),
  );

  const availableTournaments = (openTournaments ?? []).filter(
    (tournament) => !registeredActiveTournamentIds.has(tournament.id),
  );

  return (
    <div className="flex flex-col gap-8">
      <PanelPageHeading
        eyebrow={team.name}
        title="Torneos"
        description="Lo que pediste y dónde más puedes jugar."
        actions={
          <Link
            href="/torneos"
            className="inline-flex min-h-[50px] items-center justify-center rounded-full px-6 font-extrabold shadow-[inset_0_0_0_2px_#d4d4d8] hover:shadow-[inset_0_0_0_2px_currentColor]"
          >
            Ver todos
          </Link>
        }
      />

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">
          Mis solicitudes
        </h2>
        {!myRegistrations || myRegistrations.length === 0 ? (
          <EmptyVoid title="Todavía no has solicitado ninguna inscripción" />
        ) : (
          myRegistrations.map((registration) => {
            const tournament = registration.tournaments as unknown as TournamentRef;
            const organizationName = tournament?.organizations?.name ?? "El organizador";
            const stillOpen = tournament ? canRequestRegistration(tournament.status) : false;

            return (
              <PanelCard key={registration.id} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-3.5">
                  <span className="flex min-w-0 items-center gap-4.5">
                    <TeamCrest
                      size="lg"
                      initials={teamInitials(organizationName)}
                      {...teamColors(organizationName)}
                    />
                    <span className="min-w-0">
                      <span className="font-display block text-[26px] leading-none font-extrabold uppercase">
                        {tournament?.name ?? "Torneo"}
                      </span>
                      <span className="text-zinc-600">{organizationName}</span>
                    </span>
                  </span>
                  <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-zinc-200 px-3.5 text-base font-bold">
                    {registrationStatusLabel(registration.status)}
                  </span>
                </div>

                <RegistrationSteps status={registration.status} />

                <div className="flex flex-wrap items-center justify-between gap-3.5">
                  <p className="max-w-[56ch] text-zinc-600">
                    {registrationMessage(registration.status, organizationName, registration.notes, stillOpen)}
                  </p>
                  {registration.status === "rechazada" && stillOpen ? (
                    <RequestRegistrationButton
                      teamId={team.id}
                      tournamentId={registration.tournament_id}
                      label="Volver a solicitar"
                      className="inline-flex min-h-[50px] items-center justify-center rounded-full px-6 font-extrabold whitespace-nowrap shadow-[inset_0_0_0_2px_#d4d4d8] hover:shadow-[inset_0_0_0_2px_currentColor]"
                    />
                  ) : null}
                  {registration.status === "pendiente" ? (
                    <form action={cancelRegistration.bind(null, registration.id)}>
                      <button
                        type="submit"
                        className="font-extrabold text-grass underline underline-offset-4 hover:text-foreground"
                      >
                        Retirar solicitud
                      </button>
                    </form>
                  ) : null}
                </div>
              </PanelCard>
            );
          })
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">
          Abiertos ahora
        </h2>
        {availableTournaments.length === 0 ? (
          <EmptyVoid
            title="Ya pediste lugar en todos"
            description="Cuando una liga abra inscripciones, aparece aquí."
          />
        ) : (
          availableTournaments.map((tournament) => {
            const organization = tournament.organizations as unknown as { name: string } | null;
            return (
              <OpenTournamentCard
                key={tournament.id}
                teamId={team.id}
                teamName={team.name}
                activePlayerCount={activePlayerCount}
                hasDuplicateNumber={hasDuplicateNumber}
                tournament={{
                  id: tournament.id,
                  name: tournament.name,
                  organizationName: organization?.name ?? "Organizador",
                  fee: tournament.registration_fee,
                }}
              />
            );
          })
        )}
      </section>
    </div>
  );
}
