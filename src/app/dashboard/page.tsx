import Link from "next/link";

import { PanelCard } from "@/components/panel/layout";
import { StatusPill } from "@/components/panel/status-pill";
import { BUTTON_PRIMARY } from "@/components/dashboard/ui";
import { roleLabel } from "@/lib/auth/roles";
import { statusLabel, statusTone } from "@/lib/tournaments/labels";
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

function StatCard({
  label,
  value,
  children,
}: {
  label: string;
  value: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <PanelCard className="flex flex-col gap-3">
      <p className="text-base font-semibold text-zinc-600">{label}</p>
      <p className="font-mono text-4xl leading-none font-semibold tracking-[-0.03em] text-forest">
        {value}
      </p>
      {children ? <div className="flex flex-col gap-1 text-zinc-700">{children}</div> : null}
    </PanelCard>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", user!.id)
    .limit(1)
    .maybeSingle();

  const fullName = (user?.user_metadata?.full_name as string | undefined) ?? "de nuevo";

  if (!membership) {
    return (
      <PanelCard dark>
        <h1 className="font-display text-[clamp(26px,3.4vw,40px)] leading-[0.95] font-extrabold tracking-[-0.02em] uppercase">
          Hola, {fullName}
        </h1>
      </PanelCard>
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
  const activeTournaments = tournamentList.filter((t) => ACTIVE_STATUSES.includes(t.status));
  const featured =
    activeTournaments.find((t) => t.status === "en_curso") ?? activeTournaments[0] ?? null;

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

  const pendingRegistrations = registrationList.filter((r) => r.status === "pendiente");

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
    .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime())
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
  const totalPendingFees = Array.from(pendingFeesByTournament.values()).reduce(
    (a, b) => a + b,
    0,
  );

  function matchLabel(match: MatchRow) {
    const home = teamNameByRegistrationId.get(match.home_registration_id);
    const away = teamNameByRegistrationId.get(match.away_registration_id);
    const tournament = tournamentById.get(match.tournament_id);
    return `${home} vs ${away} — ${tournament?.name ?? ""}`;
  }

  return (
    <div className="flex flex-col gap-6.5">
      <PanelCard dark className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2.5">
          {featured ? (
            <StatusPill tone={statusTone(featured.status)}>{statusLabel(featured.status)}</StatusPill>
          ) : null}
          <h1 className="font-display text-[clamp(26px,3.4vw,40px)] leading-[0.95] font-extrabold tracking-[-0.02em] uppercase">
            Hola, {fullName}
          </h1>
          <p className="text-[#d9eadf]">
            Estás como {roleLabel(membership.role)}
            {featured ? (
              <>
                {" "}
                —{" "}
                <Link href={`/dashboard/torneos/${featured.slug}`} className="font-bold underline underline-offset-4">
                  {featured.name}
                </Link>{" "}
                {statusLabel(featured.status).toLowerCase()}.
              </>
            ) : (
              "."
            )}
          </p>
        </div>

        {canManage ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/torneos/nuevo" className={BUTTON_PRIMARY}>
              Nuevo torneo
            </Link>
            <Link
              href="/dashboard/miembros"
              className="inline-flex items-center justify-center rounded-full border border-white/30 px-5 py-2 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Invitar miembro
            </Link>
            <Link
              href="/dashboard/canchas"
              className="inline-flex items-center justify-center rounded-full border border-white/30 px-5 py-2 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Canchas
            </Link>
          </div>
        ) : null}
      </PanelCard>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Torneos activos" value={activeTournaments.length}>
          {activeTournaments.length === 0 ? (
            <span className="text-zinc-500">Ninguno por ahora.</span>
          ) : (
            activeTournaments.map((t) => (
              <span key={t.id}>
                <Link href={`/dashboard/torneos/${t.slug}`} className="font-bold text-grass underline underline-offset-4">
                  {t.name}
                </Link>{" "}
                — {statusLabel(t.status)}
              </span>
            ))
          )}
        </StatCard>

        <StatCard label="Equipos registrados" value={registeredTeamsCount}>
          <span className="text-zinc-500">Con inscripción activa en algún torneo de la organización.</span>
        </StatCard>

        <StatCard label="Inscripciones pendientes" value={pendingRegistrations.length}>
          {pendingRegistrations.length === 0 ? (
            <span className="text-zinc-500">Ninguna pendiente.</span>
          ) : (
            pendingRegistrations.slice(0, 5).map((r) => (
              <span key={r.id}>
                {r.teams?.name ?? "Equipo sin nombre"} —{" "}
                <Link
                  href={`/dashboard/torneos/${tournamentById.get(r.tournament_id)?.slug}/inscripciones`}
                  className="font-bold text-grass underline underline-offset-4"
                >
                  {tournamentById.get(r.tournament_id)?.name}
                </Link>
              </span>
            ))
          )}
        </StatCard>

        <StatCard label="Pagos de arbitraje pendientes" value={totalPendingFees}>
          {pendingFeesByTournament.size === 0 ? (
            <span className="text-zinc-500">Ninguno pendiente.</span>
          ) : (
            Array.from(pendingFeesByTournament.entries()).map(([tournamentId, count]) => (
              <span key={tournamentId}>
                <Link
                  href={`/dashboard/torneos/${tournamentById.get(tournamentId)?.slug}/arbitraje`}
                  className="font-bold text-grass underline underline-offset-4"
                >
                  {tournamentById.get(tournamentId)?.name}
                </Link>{" "}
                — {count} {count === 1 ? "pendiente" : "pendientes"}
              </span>
            ))
          )}
        </StatCard>

        <StatCard label="Próximos partidos" value={upcomingMatches.length}>
          {upcomingMatches.length === 0 ? (
            <span className="text-zinc-500">Ninguno programado.</span>
          ) : (
            upcomingMatches.map((m) => (
              <span key={m.id}>
                {matchLabel(m)} — {new Date(m.scheduled_at!).toLocaleString("es-MX")}
              </span>
            ))
          )}
        </StatCard>

        <StatCard label="Partidos pendientes de resultado" value={pendingResultMatches.length}>
          {pendingResultMatches.length === 0 ? (
            <span className="text-zinc-500">Ninguno pendiente.</span>
          ) : (
            pendingResultMatches.slice(0, 5).map((m) => (
              <span key={m.id}>
                <Link
                  href={`/dashboard/torneos/${tournamentById.get(m.tournament_id)?.slug}/partidos/${m.id}`}
                  className="font-bold text-grass underline underline-offset-4"
                >
                  {matchLabel(m)}
                </Link>
              </span>
            ))
          )}
        </StatCard>
      </section>
    </div>
  );
}
