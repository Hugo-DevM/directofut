import { registrationStatusLabel } from "@/lib/registrations/labels";
import { statusLabel } from "@/lib/tournaments/labels";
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
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Mis inscripciones
        </h1>
        <ul className="mt-4 flex flex-col gap-2">
          {myRegistrations?.map((registration) => {
            const tournament = registration.tournaments as unknown as TournamentRef;
            return (
              <li
                key={registration.id}
                className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-3"
              >
                <span>
                  {tournament?.name} —{" "}
                  {registrationStatusLabel(registration.status)}
                </span>
                {registration.status === "pendiente" ? (
                  <form
                    action={cancelRegistration.bind(null, registration.id)}
                  >
                    <button
                      type="submit"
                      className="text-sm text-red-600 underline"
                    >
                      Cancelar
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
          {myRegistrations?.length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Todavía no has solicitado ninguna inscripción.
            </li>
          ) : null}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-xl text-[var(--color-forest)]">
          Torneos abiertos
        </h2>
        <ul className="mt-4 flex flex-col gap-2">
          {availableTournaments.map((tournament) => {
            const organization = tournament.organizations as unknown as OrganizationRef;
            return (
              <li
                key={tournament.id}
                className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-3"
              >
                <span>
                  {tournament.name}
                  {organization?.name ? ` — ${organization.name}` : ""} ·{" "}
                  {statusLabel(tournament.status)}
                  {tournament.registration_fee
                    ? ` · $${tournament.registration_fee}`
                    : ""}
                </span>
                <RequestRegistrationButton
                  teamId={team.id}
                  tournamentId={tournament.id}
                />
              </li>
            );
          })}
          {availableTournaments.length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              No hay torneos abiertos a inscripción por ahora.
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
