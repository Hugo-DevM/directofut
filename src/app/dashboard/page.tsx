import Link from "next/link";

import { roleLabel } from "@/lib/auth/roles";
import { statusLabel } from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type TournamentRow = { id: string; name: string; slug: string; status: string };
type RegistrationRow = {
  id: string;
  tournament_id: string;
  team_id: string;
  status: string;
  teams: { name: string } | null;
};
type MatchRow = {
  id: string;
  tournament_id: string;
  home_registration_id: string;
  away_registration_id: string;
  scheduled_at: string | null;
  status: string;
};

const ACTIVE_STATUSES = ["inscripciones_abiertas", "en_curso"];
const SCHEDULED_STATUSES = ["programado", "confirmado"];

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id, role, organizations(name)")
    .eq("user_id", user!.id)
    .limit(1)
    .maybeSingle();

  const organization = membership?.organizations as unknown as {
    name: string;
  } | null;

  if (!membership) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Hola, {(user?.user_metadata?.full_name as string | undefined) ?? "de nuevo"}
        </h1>
      </div>
    );
  }

  const canManage = membership.role === "owner" || membership.role === "manager";

  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("id, name, slug, status")
    .eq("organization_id", membership.organization_id);

  const tournamentList = (tournaments ?? []) as TournamentRow[];
  const tournamentIds = tournamentList.map((t) => t.id);
  const tournamentById = new Map(tournamentList.map((t) => [t.id, t]));
  const activeTournaments = tournamentList.filter((t) =>
    ACTIVE_STATUSES.includes(t.status),
  );

  const [{ data: registrations }, { data: matches }] =
    tournamentIds.length > 0
      ? await Promise.all([
          supabase
            .from("team_tournament_registrations")
            .select("id, tournament_id, team_id, status, teams(name)")
            .in("tournament_id", tournamentIds),
          supabase
            .from("matches")
            .select(
              "id, tournament_id, home_registration_id, away_registration_id, scheduled_at, status",
            )
            .in("tournament_id", tournamentIds),
        ])
      : [{ data: [] as RegistrationRow[] }, { data: [] as MatchRow[] }];

  const registrationList = (registrations ?? []) as RegistrationRow[];
  const matchList = (matches ?? []) as MatchRow[];

  const teamNameByRegistrationId = new Map(
    registrationList.map((r) => [r.id, r.teams?.name ?? "Equipo sin nombre"]),
  );

  const pendingRegistrations = registrationList.filter(
    (r) => r.status === "pendiente",
  );

  const registeredTeamsCount = new Set(
    registrationList
      .filter((r) => !["rechazada", "cancelada"].includes(r.status))
      .map((r) => r.team_id),
  ).size;

  const now = new Date().getTime();

  const upcomingMatches = matchList
    .filter(
      (m) =>
        m.scheduled_at !== null &&
        new Date(m.scheduled_at).getTime() > now &&
        SCHEDULED_STATUSES.includes(m.status),
    )
    .sort(
      (a, b) =>
        new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime(),
    )
    .slice(0, 5);

  const pendingResultMatches = matchList.filter(
    (m) =>
      SCHEDULED_STATUSES.includes(m.status) &&
      (m.scheduled_at === null || new Date(m.scheduled_at).getTime() <= now),
  );

  const matchIds = matchList.map((m) => m.id);
  const tournamentIdByMatchId = new Map(matchList.map((m) => [m.id, m.tournament_id]));

  const { data: pendingFees } =
    matchIds.length > 0
      ? await supabase
          .from("referee_fees")
          .select("id, match_id")
          .in("match_id", matchIds)
          .in("status", ["pendiente", "parcial"])
      : { data: [] as { id: string; match_id: string }[] };

  const pendingFeesByTournament = new Map<string, number>();
  for (const fee of pendingFees ?? []) {
    const tournamentId = tournamentIdByMatchId.get(fee.match_id);
    if (!tournamentId) continue;
    pendingFeesByTournament.set(
      tournamentId,
      (pendingFeesByTournament.get(tournamentId) ?? 0) + 1,
    );
  }

  function matchLabel(match: MatchRow) {
    const home = teamNameByRegistrationId.get(match.home_registration_id);
    const away = teamNameByRegistrationId.get(match.away_registration_id);
    const tournament = tournamentById.get(match.tournament_id);
    return `${home} vs ${away} — ${tournament?.name ?? ""}`;
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Hola, {(user?.user_metadata?.full_name as string | undefined) ?? "de nuevo"}
        </h1>
        <p className="text-[var(--foreground)]/70">
          Estás en <strong>{organization?.name}</strong> como{" "}
          {roleLabel(membership.role)}.
        </p>
      </div>

      {canManage ? (
        <section className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/torneos/nuevo"
            className="rounded-full bg-[var(--color-amber)] px-4 py-2 text-sm font-medium text-[var(--color-amber-ink)]"
          >
            Nuevo torneo
          </Link>
          <Link
            href="/dashboard/miembros"
            className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium"
          >
            Invitar miembro
          </Link>
          <Link
            href="/dashboard/canchas"
            className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium"
          >
            Canchas
          </Link>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase text-[var(--foreground)]/60">
            Torneos activos
          </p>
          <p className="text-2xl font-semibold">{activeTournaments.length}</p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {activeTournaments.map((t) => (
              <li key={t.id}>
                <Link href={`/dashboard/torneos/${t.slug}`} className="underline">
                  {t.name}
                </Link>{" "}
                — {statusLabel(t.status)}
              </li>
            ))}
            {activeTournaments.length === 0 ? (
              <li className="text-[var(--foreground)]/60">Ninguno por ahora.</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase text-[var(--foreground)]/60">
            Equipos registrados
          </p>
          <p className="text-2xl font-semibold">{registeredTeamsCount}</p>
          <p className="mt-2 text-sm text-[var(--foreground)]/60">
            Con inscripción activa en algún torneo de la organización.
          </p>
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase text-[var(--foreground)]/60">
            Inscripciones pendientes
          </p>
          <p className="text-2xl font-semibold">{pendingRegistrations.length}</p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {pendingRegistrations.slice(0, 5).map((r) => (
              <li key={r.id}>
                {r.teams?.name ?? "Equipo sin nombre"} —{" "}
                <Link
                  href={`/dashboard/torneos/${tournamentById.get(r.tournament_id)?.slug}/inscripciones`}
                  className="underline"
                >
                  {tournamentById.get(r.tournament_id)?.name}
                </Link>
              </li>
            ))}
            {pendingRegistrations.length === 0 ? (
              <li className="text-[var(--foreground)]/60">Ninguna pendiente.</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase text-[var(--foreground)]/60">
            Pagos de arbitraje pendientes
          </p>
          <p className="text-2xl font-semibold">
            {Array.from(pendingFeesByTournament.values()).reduce((a, b) => a + b, 0)}
          </p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {Array.from(pendingFeesByTournament.entries()).map(([tournamentId, count]) => (
              <li key={tournamentId}>
                <Link
                  href={`/dashboard/torneos/${tournamentById.get(tournamentId)?.slug}/arbitraje`}
                  className="underline"
                >
                  {tournamentById.get(tournamentId)?.name}
                </Link>{" "}
                — {count} {count === 1 ? "pendiente" : "pendientes"}
              </li>
            ))}
            {pendingFeesByTournament.size === 0 ? (
              <li className="text-[var(--foreground)]/60">Ninguno pendiente.</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase text-[var(--foreground)]/60">
            Próximos partidos
          </p>
          <p className="text-2xl font-semibold">{upcomingMatches.length}</p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {upcomingMatches.map((m) => (
              <li key={m.id}>
                {matchLabel(m)} —{" "}
                {new Date(m.scheduled_at!).toLocaleString("es-MX")}
              </li>
            ))}
            {upcomingMatches.length === 0 ? (
              <li className="text-[var(--foreground)]/60">Ninguno programado.</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase text-[var(--foreground)]/60">
            Partidos pendientes de resultado
          </p>
          <p className="text-2xl font-semibold">{pendingResultMatches.length}</p>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {pendingResultMatches.slice(0, 5).map((m) => (
              <li key={m.id}>
                <Link
                  href={`/dashboard/torneos/${tournamentById.get(m.tournament_id)?.slug}/partidos/${m.id}`}
                  className="underline"
                >
                  {matchLabel(m)}
                </Link>
              </li>
            ))}
            {pendingResultMatches.length === 0 ? (
              <li className="text-[var(--foreground)]/60">Ninguno pendiente.</li>
            ) : null}
          </ul>
        </div>
      </section>
    </div>
  );
}
