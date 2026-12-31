import { EmptyState, Panel, Pill } from "@/components/dashboard/ui";
import { registrationStatusLabel } from "@/lib/registrations/labels";
import { statusLabel, statusTone } from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";

import { cancelRegistration } from "./actions";
import { RequestRegistrationButton } from "./request-registration-button";

export const instant = false;

type TournamentRef = { name: string; slug: string } | null;
type OrganizationRef = { name: string } | null;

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

  const { data: myRegistrations } = await supabase
    .from("team_tournament_registrations")
    .select("id, status, tournament_id, tournaments(name, slug)")
    .eq("team_id", team.id)
    .order("requested_at", { ascending: false });

  const registeredTournamentIds = new Set(
    (myRegistrations ?? []).map((registration) => registration.tournament_id),
  );

  const { data: openTournaments } = await supabase
    .from("tournaments")
    .select("id, name, slug, status, registration_fee, organizations(name)")
    .in("status", ["inscripciones_abiertas", "en_curso"])
    .order("created_at", { ascending: false });

  const availableTournaments = (openTournaments ?? []).filter(
    (tournament) => !registeredTournamentIds.has(tournament.id),
  );

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
          Mis inscripciones
        </h1>
        {myRegistrations?.length === 0 ? (
          <EmptyState>Todavía no has solicitado ninguna inscripción.</EmptyState>
        ) : (
          <Panel className="p-0">
            <ul className="divide-y divide-zinc-100">
              {myRegistrations?.map((registration) => {
                const tournament = registration.tournaments as unknown as TournamentRef;
                return (
                  <li
                    key={registration.id}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-semibold text-forest">{tournament?.name}</span>
                      <Pill>{registrationStatusLabel(registration.status)}</Pill>
                    </span>
                    {registration.status === "pendiente" ? (
                      <form action={cancelRegistration.bind(null, registration.id)}>
                        <button
                          type="submit"
                          className="text-sm font-semibold text-red-600 underline underline-offset-4"
                        >
                          Cancelar
                        </button>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Torneos abiertos
        </h2>
        {availableTournaments.length === 0 ? (
          <EmptyState>No hay torneos abiertos a inscripción por ahora.</EmptyState>
        ) : (
          <Panel className="p-0">
            <ul className="divide-y divide-zinc-100">
              {availableTournaments.map((tournament) => {
                const organization = tournament.organizations as unknown as OrganizationRef;
                return (
                  <li
                    key={tournament.id}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-forest">{tournament.name}</span>
                      <span className="text-zinc-600">
                        {organization?.name ?? ""}
                        {tournament.registration_fee
                          ? ` · $${tournament.registration_fee}`
                          : ""}
                      </span>
                      <Pill tone={statusTone(tournament.status)}>
                        {statusLabel(tournament.status)}
                      </Pill>
                    </span>
                    <RequestRegistrationButton
                      teamId={team.id}
                      tournamentId={tournament.id}
                    />
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </section>
    </div>
  );
}
