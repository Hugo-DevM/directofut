import Link from "next/link";
import { notFound } from "next/navigation";

import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";

import { RequestRegistrationButton } from "@/app/mi-equipo/torneos/request-registration-button";
import { CopyLinkButton } from "@/components/panel/copy-link-button";
import { TeamCrest } from "@/components/panel/crest";
import { EmptyVoid, PanelCard } from "@/components/panel/layout";
import { PublicNav } from "@/components/panel/public-nav";
import { StatusPill } from "@/components/panel/status-pill";
import { teamColors, teamInitials } from "@/lib/panel/crest";
import { shortLabel } from "@/lib/panel/date";
import { registrationStatusLabel } from "@/lib/registrations/labels";
import {
  FORMAT_LABELS,
  LEVEL_LABELS,
  SEX_LABELS,
  statusLabel,
  statusTone,
} from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";
import { canRequestRegistration } from "@/lib/validations/registration";
import { computeStandings, computeTopScorers } from "@/lib/standings";

import { TrackMyTeam, type TeamNextMatch } from "./track-my-team";

export const instant = false;

const SCHEDULED_STATUSES = ["programado", "confirmado"];

type OrganizationRef = { name: string; slug: string; logo_url: string | null } | null;
type TeamRef = { id: string; teams: { name: string } | null };
type PlayerRef = { id: string; first_name: string; last_name: string };
type PublicMatchRow = {
  id: string;
  matchday_id: string | null;
  home_registration_id: string;
  away_registration_id: string;
  scheduled_at: string | null;
  status: string;
  home_score: number | null;
  away_score: number | null;
  fields: { name: string } | null;
};

export default async function TorneoPublicoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select(
      "id, name, description, location, starts_on, ends_on, status, format, sex, level, age_min, age_max, additional_rules, registration_fee, registration_instructions, min_teams, max_teams, points_win, points_draw, points_loss, use_head_to_head_tiebreaker, organizations(name, slug, logo_url)",
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!tournament) {
    notFound();
  }

  const organization = tournament.organizations as unknown as OrganizationRef;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let team: { id: string } | null = null;
  let existingRegistrationStatus: string | null = null;

  if (user) {
    const { data: ownTeam } = await supabase
      .from("teams")
      .select("id")
      .eq("captain_id", user.id)
      .limit(1)
      .maybeSingle();
    team = ownTeam;

    if (team) {
      const { data: registration } = await supabase
        .from("team_tournament_registrations")
        .select("status")
        .eq("team_id", team.id)
        .eq("tournament_id", tournament.id)
        .maybeSingle();
      existingRegistrationStatus = registration?.status ?? null;
    }
  }

  const [{ data: registrations }, { data: matches }, { data: goals }] = await Promise.all([
    supabase
      .from("team_tournament_registrations")
      .select("id, status, teams(name)")
      .eq("tournament_id", tournament.id),
    supabase
      .from("matches")
      .select(
        "id, matchday_id, home_registration_id, away_registration_id, scheduled_at, status, home_score, away_score, fields(name)",
      )
      .eq("tournament_id", tournament.id)
      .order("scheduled_at", { ascending: true }),
    supabase
      .from("match_goals")
      .select("player_id, players(id, first_name, last_name), matches!inner(tournament_id)")
      .eq("matches.tournament_id", tournament.id),
  ]);

  const registeredTeams = (registrations ?? []).filter(
    (r) => !["rechazada", "cancelada"].includes(r.status),
  );
  const teamNames = new Map(
    (registeredTeams as unknown as TeamRef[]).map((r) => [r.id, r.teams?.name ?? "Equipo sin nombre"]),
  );

  const matchRows = (matches ?? []) as unknown as PublicMatchRow[];

  const standings = computeStandings(
    matchRows.map((m) => ({
      homeRegistrationId: m.home_registration_id,
      awayRegistrationId: m.away_registration_id,
      status: m.status,
      homeScore: m.home_score,
      awayScore: m.away_score,
    })),
    teamNames,
    {
      pointsWin: tournament.points_win,
      pointsDraw: tournament.points_draw,
      pointsLoss: tournament.points_loss,
    },
    { useHeadToHead: tournament.use_head_to_head_tiebreaker },
  );

  const playerNames = new Map(
    (goals ?? [])
      .map((g) => g.players as unknown as PlayerRef | null)
      .filter((p): p is PlayerRef => p !== null)
      .map((p) => [p.id, `${p.first_name} ${p.last_name}`] as const),
  );

  const topScorers = computeTopScorers(
    (goals ?? []).map((g) => ({ playerId: g.player_id })),
    playerNames,
  );

  const now = new Date().getTime();
  const upcoming = matchRows
    .filter((m) => SCHEDULED_STATUSES.includes(m.status) && m.scheduled_at !== null && new Date(m.scheduled_at!).getTime() >= now)
    .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime());
  const nextDate = upcoming[0]?.scheduled_at ? upcoming[0].scheduled_at.slice(0, 10) : null;
  const nextRoundMatches = nextDate ? upcoming.filter((m) => m.scheduled_at?.slice(0, 10) === nextDate) : [];

  const isEnCurso = tournament.status === "en_curso";
  const isOpenForRegistration = canRequestRegistration(tournament.status);
  const registeredTeamsCount = registeredTeams.length;

  const nextMatchByTeam: Record<string, TeamNextMatch> = {};
  for (const registrationId of teamNames.keys()) {
    const own = upcoming.find(
      (m) => m.home_registration_id === registrationId || m.away_registration_id === registrationId,
    );
    if (!own) {
      nextMatchByTeam[registrationId] = null;
      continue;
    }
    const opponentId = own.home_registration_id === registrationId ? own.away_registration_id : own.home_registration_id;
    nextMatchByTeam[registrationId] = {
      opponentName: teamNames.get(opponentId) ?? "Equipo",
      when: own.scheduled_at
        ? new Date(own.scheduled_at).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" }) +
          " · " +
          new Date(own.scheduled_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })
        : null,
    };
  }
  const teamOptions = Array.from(teamNames.entries()).map(([value, label]) => ({ value, label }));

  const ficha: { label: string; value: string }[] = [
    { label: "Formato", value: FORMAT_LABELS[tournament.format as keyof typeof FORMAT_LABELS] },
    {
      label: "Sexo / Nivel",
      value: `${SEX_LABELS[tournament.sex as keyof typeof SEX_LABELS]} · ${(tournament.level ?? [])
        .map((l: string) => LEVEL_LABELS[l as keyof typeof LEVEL_LABELS])
        .join(", ")}`,
    },
  ];
  if (tournament.location) ficha.push({ label: "Ubicación", value: tournament.location });
  if (tournament.starts_on) {
    ficha.push({
      label: "Fechas",
      value: `${shortLabel(tournament.starts_on)}${tournament.ends_on ? ` – ${shortLabel(tournament.ends_on)}` : ""}`,
    });
  }
  if (tournament.age_min || tournament.age_max) {
    ficha.push({ label: "Edad", value: `${tournament.age_min ?? "?"} – ${tournament.age_max ?? "?"} años` });
  }
  if (!isOpenForRegistration && tournament.registration_fee) {
    ficha.push({ label: "Cuota de inscripción", value: `$${tournament.registration_fee}` });
  }

  return (
    <div className="min-h-screen bg-surface">
      <PublicNav />
      <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-6.5 px-4 py-7 sm:px-7.5 sm:py-8">
        <section className="relative overflow-hidden rounded-[20px] bg-forest px-[18px] pt-5.5 pb-7 text-white sm:px-10 sm:pt-8.5 sm:pb-10.5">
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
          <div className="relative">
            <Link
              href="/torneos"
              className="inline-flex w-max items-center gap-1.5 text-base font-extrabold text-[#b9d6c5] hover:text-white"
            >
              <ArrowLeft aria-hidden size={18} />
              Todos los torneos
            </Link>
            <h1 className="mt-5.5 text-[clamp(46px,7vw,96px)] leading-[0.95] font-extrabold uppercase">
              {tournament.name}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill tone={statusTone(tournament.status)}>{statusLabel(tournament.status)}</StatusPill>
              {organization ? (
                <Link
                  href={`/organizaciones/${organization.slug}`}
                  className="font-extrabold underline underline-offset-4"
                >
                  Organiza {organization.name}
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="order-2 flex flex-col gap-5 lg:order-1">
            {isEnCurso ? (
              <>
                <PanelCard>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-[28px]">Próxima jornada</h2>
                    {nextDate ? (
                      <span className="text-zinc-600">
                        {new Date(`${nextDate}T12:00:00Z`).toLocaleDateString("es-MX", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}
                      </span>
                    ) : null}
                  </div>
                  {nextRoundMatches.length === 0 ? (
                    <p className="mt-2.5 text-zinc-600">Sin partidos programados todavía.</p>
                  ) : (
                    <ul className="mt-2.5">
                      {nextRoundMatches.map((m) => {
                        const home = teamNames.get(m.home_registration_id) ?? "Equipo";
                        const away = teamNames.get(m.away_registration_id) ?? "Equipo";
                        return (
                          <li
                            key={m.id}
                            className="flex flex-wrap items-center gap-2.5 border-t border-zinc-200 py-3.5 first:border-t-0 sm:flex-nowrap sm:gap-4"
                          >
                            <span className="font-mono font-extrabold">
                              {m.scheduled_at
                                ? new Date(m.scheduled_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })
                                : "--:--"}
                            </span>
                            <span className="flex min-w-0 flex-1 items-center gap-2">
                              <span>{home}</span>
                              <TeamCrest initials={teamInitials(home)} {...teamColors(home)} />
                              <span className="text-zinc-500">vs</span>
                              <TeamCrest initials={teamInitials(away)} {...teamColors(away)} />
                              <span>{away}</span>
                            </span>
                            <span className="text-base whitespace-nowrap text-zinc-600">{m.fields?.name ?? "Cancha por definir"}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </PanelCard>

                <section className="flex flex-col gap-3">
                  <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">Tabla</h2>
                  {standings.length === 0 ? (
                    <EmptyVoid title="Aún sin resultados" />
                  ) : (
                    <PanelCard className="overflow-x-auto p-0">
                      <table className="w-full min-w-[560px] text-left">
                        <thead>
                          <tr className="border-b-2 border-zinc-300 text-base font-semibold text-zinc-600">
                            <th className="py-3 pr-3 pl-6">Equipo</th>
                            <th className="px-2">J</th>
                            <th className="hidden px-2 sm:table-cell">G</th>
                            <th className="hidden px-2 sm:table-cell">E</th>
                            <th className="hidden px-2 sm:table-cell">P</th>
                            <th className="px-2">Dif.</th>
                            <th className="px-2 pr-6">Pts.</th>
                          </tr>
                        </thead>
                        <tbody className="font-mono">
                          {standings.map((row, index) => (
                            <tr key={row.registrationId} className="border-t border-zinc-200">
                              <td className="py-3 pr-3 pl-6 font-sans font-extrabold">
                                <span className="flex items-center gap-3">
                                  <TeamCrest initials={teamInitials(row.teamName)} {...teamColors(row.teamName)} />
                                  {index + 1}. {row.teamName}
                                </span>
                              </td>
                              <td className="px-2">{row.played}</td>
                              <td className="hidden px-2 sm:table-cell">{row.won}</td>
                              <td className="hidden px-2 sm:table-cell">{row.drawn}</td>
                              <td className="hidden px-2 sm:table-cell">{row.lost}</td>
                              <td className="px-2">{row.goalDifference}</td>
                              <td className="px-2 pr-6 text-[21px] font-extrabold">{row.points}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </PanelCard>
                  )}
                </section>

                <section className="flex flex-col gap-3">
                  <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">Goleo</h2>
                  {topScorers.length === 0 ? (
                    <EmptyVoid title="Aún sin goles registrados" />
                  ) : (
                    <PanelCard className="p-0">
                      <ol className="divide-y divide-zinc-200">
                        {topScorers.map((row, index) => (
                          <li key={row.playerId} className="flex items-center gap-4 px-6 py-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest font-mono font-bold text-white">
                              {index + 1}
                            </span>
                            <span className="min-w-0 flex-1 font-extrabold">{row.playerName}</span>
                            <span className="font-mono text-[28px] font-semibold">{row.goals}</span>
                          </li>
                        ))}
                      </ol>
                    </PanelCard>
                  )}
                </section>
              </>
            ) : null}

            <PanelCard>
              <h2 className="text-[28px]">De qué va</h2>
              <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {ficha.map((f) => (
                  <div key={f.label}>
                    <dt className="text-zinc-600">{f.label}</dt>
                    <dd className="mt-0.5 text-lg font-extrabold">{f.value}</dd>
                  </div>
                ))}
              </dl>
              {tournament.description ? <p className="mt-4 text-zinc-700">{tournament.description}</p> : null}
            </PanelCard>

            {tournament.additional_rules ? (
              <PanelCard>
                <h2 className="text-[28px]">Reglas adicionales</h2>
                <p className="mt-1 text-zinc-700">{tournament.additional_rules}</p>
              </PanelCard>
            ) : null}

            {isOpenForRegistration && !isEnCurso ? (
              <PanelCard>
                <h2 className="text-[28px]">Calendario, tabla y goleo</h2>
                <p className="mt-2.5 max-w-[56ch] text-zinc-600">
                  Salen aquí mismo cuando cierren las inscripciones. Guarda este enlace: no cambia.
                </p>
              </PanelCard>
            ) : null}
          </div>

          <aside className="order-1 flex flex-col gap-4.5 lg:sticky lg:top-6 lg:order-2">
            {isOpenForRegistration ? (
              <PanelCard className="flex flex-col gap-4.5">
                {tournament.registration_fee ? (
                  <div>
                    <span className="text-zinc-600">Cuota por equipo</span>
                    <div className="font-mono text-[54px] leading-[1.1] font-semibold">
                      ${tournament.registration_fee}
                    </div>
                  </div>
                ) : null}

                {!user ? (
                  <>
                    <Link
                      href="/registro/equipo"
                      className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-amber px-6 font-extrabold text-amber-ink hover:bg-[#ffc04a]"
                    >
                      Inscribir a mi equipo
                    </Link>
                    <p className="text-zinc-600">¿Aún no tienes equipo aquí? Lo creas en el mismo paso.</p>
                  </>
                ) : !team ? (
                  <p className="text-zinc-600">Tu cuenta no tiene un equipo asociado.</p>
                ) : existingRegistrationStatus ? (
                  <p className="text-zinc-700">
                    Tu equipo ya tiene una solicitud: <strong>{registrationStatusLabel(existingRegistrationStatus)}</strong>
                  </p>
                ) : (
                  <RequestRegistrationButton teamId={team.id} tournamentId={tournament.id} />
                )}

                {tournament.registration_instructions ? (
                  <div className="border-t border-zinc-200 pt-4">
                    <span className="font-extrabold">Cómo se paga</span>
                    <p className="text-zinc-600">{tournament.registration_instructions}</p>
                  </div>
                ) : null}
              </PanelCard>
            ) : null}

            {isOpenForRegistration && (tournament.max_teams || tournament.min_teams) ? (
              <PanelCard>
                <span className="font-extrabold">Hay lugar</span>
                <p className="text-zinc-600">
                  {registeredTeamsCount}
                  {tournament.max_teams ? ` de ${tournament.max_teams}` : ""} equipos inscritos.
                  {tournament.min_teams ? ` Arranca con ${tournament.min_teams}.` : ""}
                </p>
              </PanelCard>
            ) : null}

            {isEnCurso && teamOptions.length > 0 ? (
              <PanelCard>
                <h3 className="mb-3">Sigue a tu equipo</h3>
                <TrackMyTeam teams={teamOptions} nextMatchByTeam={nextMatchByTeam} />
              </PanelCard>
            ) : null}

            <CopyLinkButton label="Compartir torneo" />
          </aside>
        </div>
      </main>
    </div>
  );
}
