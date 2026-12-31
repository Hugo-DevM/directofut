import Link from "next/link";
import { notFound } from "next/navigation";

import { RequestRegistrationButton } from "@/app/mi-equipo/torneos/request-registration-button";
import { BackLink, Panel, Pill } from "@/components/dashboard/ui";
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

export const instant = false;

const MATCH_STATUS_LABELS: Record<string, string> = {
  programado: "Programado",
  confirmado: "Confirmado",
  jugado: "Jugado",
  suspendido: "Suspendido",
  cancelado: "Cancelado",
};

type OrganizationRef = { name: string; slug: string } | null;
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
      "id, name, description, location, starts_on, ends_on, status, format, sex, level, age_min, age_max, additional_rules, registration_fee, registration_instructions, points_win, points_draw, points_loss, use_head_to_head_tiebreaker, organizations(name, slug)",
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

  const [{ data: registrations }, { data: matches }, { data: goals }, { data: matchdays }] =
    await Promise.all([
      supabase
        .from("team_tournament_registrations")
        .select("id, teams(name)")
        .eq("tournament_id", tournament.id),
      supabase
        .from("matches")
        .select(
          "id, matchday_id, home_registration_id, away_registration_id, scheduled_at, status, home_score, away_score",
        )
        .eq("tournament_id", tournament.id)
        .order("scheduled_at", { ascending: true }),
      supabase
        .from("match_goals")
        .select(
          "player_id, players(id, first_name, last_name), matches!inner(tournament_id)",
        )
        .eq("matches.tournament_id", tournament.id),
      supabase
        .from("matchdays")
        .select("id, number, name")
        .eq("tournament_id", tournament.id)
        .order("number", { ascending: true }),
    ]);

  const teamNames = new Map(
    ((registrations ?? []) as unknown as TeamRef[]).map((r) => [
      r.id,
      r.teams?.name ?? "Equipo sin nombre",
    ]),
  );

  const standings = computeStandings(
    (matches ?? []).map((m) => ({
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

  const matchesByMatchday = new Map<string | null, PublicMatchRow[]>();
  for (const match of (matches ?? []) as PublicMatchRow[]) {
    const key = match.matchday_id;
    if (!matchesByMatchday.has(key)) {
      matchesByMatchday.set(key, []);
    }
    matchesByMatchday.get(key)!.push(match);
  }

  function renderPublicMatch(match: PublicMatchRow) {
    const home = teamNames.get(match.home_registration_id) ?? "Equipo sin nombre";
    const away = teamNames.get(match.away_registration_id) ?? "Equipo sin nombre";

    return (
      <li
        key={match.id}
        id={match.id}
        className="flex flex-col gap-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between scroll-mt-6"
      >
        <p className="font-semibold text-forest">
          {home}
          {match.home_score !== null && match.away_score !== null ? (
            <span className="mx-2 font-mono text-zinc-800">
              {match.home_score} – {match.away_score}
            </span>
          ) : (
            <span className="mx-2 font-normal text-zinc-400">vs</span>
          )}
          {away}
        </p>
        <p className="text-zinc-500">
          {match.scheduled_at
            ? new Date(match.scheduled_at).toLocaleString("es-MX")
            : "Sin horario"}{" "}
          · {MATCH_STATUS_LABELS[match.status] ?? match.status}
        </p>
      </li>
    );
  }

  const hasAnyMatch = (matches ?? []).length > 0;

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-16">
      <div className="flex flex-col gap-2 rounded-2xl bg-forest px-6 py-6 text-white">
        <BackLink href="/torneos">Directorio de torneos</BackLink>
        <h1 className="font-display text-[clamp(26px,4vw,38px)] leading-[0.95] font-extrabold tracking-[-0.02em] uppercase">
          {tournament.name}
        </h1>
        <p className="flex flex-wrap items-center gap-2 text-sm text-[#d9eadf]">
          {organization ? (
            <Link
              href={`/organizaciones/${organization.slug}`}
              className="font-semibold text-white underline underline-offset-4"
            >
              {organization.name}
            </Link>
          ) : null}
          <Pill tone={statusTone(tournament.status)}>{statusLabel(tournament.status)}</Pill>
        </p>
      </div>

      <Panel>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              Formato
            </dt>
            <dd className="text-forest">
              {FORMAT_LABELS[tournament.format as keyof typeof FORMAT_LABELS]}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              Sexo / Nivel
            </dt>
            <dd className="text-forest">
              {SEX_LABELS[tournament.sex as keyof typeof SEX_LABELS]} ·{" "}
              {(tournament.level ?? [])
                .map((level: string) => LEVEL_LABELS[level as keyof typeof LEVEL_LABELS])
                .join(", ")}
            </dd>
          </div>
          {tournament.location ? (
            <div>
              <dt className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                Ubicación
              </dt>
              <dd className="text-forest">{tournament.location}</dd>
            </div>
          ) : null}
          {tournament.starts_on ? (
            <div>
              <dt className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                Fechas
              </dt>
              <dd className="font-mono text-forest">
                {tournament.starts_on}
                {tournament.ends_on ? ` – ${tournament.ends_on}` : ""}
              </dd>
            </div>
          ) : null}
          {tournament.registration_fee ? (
            <div>
              <dt className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                Cuota de inscripción
              </dt>
              <dd className="font-mono text-forest">${tournament.registration_fee}</dd>
            </div>
          ) : null}
          {tournament.age_min || tournament.age_max ? (
            <div>
              <dt className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                Edad
              </dt>
              <dd className="text-forest">
                {tournament.age_min ?? "?"} – {tournament.age_max ?? "?"} años
              </dd>
            </div>
          ) : null}
        </dl>

        {tournament.description ? (
          <p className="mt-4 text-zinc-700">{tournament.description}</p>
        ) : null}
      </Panel>

      {tournament.additional_rules ? (
        <Panel className="bg-surface">
          <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
            Reglas adicionales
          </p>
          <p className="mt-1 text-sm text-zinc-700">{tournament.additional_rules}</p>
        </Panel>
      ) : null}

      {tournament.registration_instructions ? (
        <Panel className="bg-surface">
          <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
            Instrucciones de pago
          </p>
          <p className="mt-1 text-sm text-zinc-700">
            {tournament.registration_instructions}
          </p>
        </Panel>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Calendario
        </h2>
        {!hasAnyMatch ? (
          <p className="text-sm text-zinc-500">Aún no hay partidos programados.</p>
        ) : (
          <>
            {(matchdays ?? []).map((matchday) => (
              <div key={matchday.id} className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-zinc-600">
                  Jornada {matchday.number}
                  {matchday.name ? ` — ${matchday.name}` : ""}
                </h3>
                <ul className="flex flex-col gap-2">
                  {(matchesByMatchday.get(matchday.id) ?? []).map(renderPublicMatch)}
                </ul>
              </div>
            ))}
            {(matchesByMatchday.get(null) ?? []).length > 0 ? (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-zinc-600">
                  Partidos sin jornada
                </h3>
                <ul className="flex flex-col gap-2">
                  {(matchesByMatchday.get(null) ?? []).map(renderPublicMatch)}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Tabla de posiciones
        </h2>
        {standings.length === 0 ? (
          <p className="text-sm text-zinc-500">Aún sin resultados.</p>
        ) : (
          <Panel className="overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                  <th className="py-3 pr-3 pl-5">Equipo</th>
                  <th className="px-2">PJ</th>
                  <th className="px-2">PG</th>
                  <th className="px-2">PE</th>
                  <th className="px-2">PP</th>
                  <th className="px-2">GF</th>
                  <th className="px-2">GC</th>
                  <th className="px-2">DIF</th>
                  <th className="px-2 pr-5">PTS</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {standings.map((row, index) => (
                  <tr key={row.registrationId} className="border-b border-zinc-100 last:border-0">
                    <td className="py-2.5 pr-3 pl-5 font-sans font-semibold text-forest">
                      {index + 1}. {row.teamName}
                    </td>
                    <td className="px-2">{row.played}</td>
                    <td className="px-2">{row.won}</td>
                    <td className="px-2">{row.drawn}</td>
                    <td className="px-2">{row.lost}</td>
                    <td className="px-2">{row.goalsFor}</td>
                    <td className="px-2">{row.goalsAgainst}</td>
                    <td className="px-2">{row.goalDifference}</td>
                    <td className="px-2 pr-5 font-semibold text-forest">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Goleadores
        </h2>
        {topScorers.length === 0 ? (
          <p className="text-sm text-zinc-500">Aún sin goles registrados.</p>
        ) : (
          <Panel className="p-0">
            <ol className="divide-y divide-zinc-100 text-sm">
              {topScorers.map((row, index) => (
                <li key={row.playerId} className="flex items-center justify-between px-5 py-2.5">
                  <span className="font-semibold text-forest">
                    {index + 1}. {row.playerName}
                  </span>
                  <span className="font-mono text-zinc-600">
                    {row.goals} {row.goals === 1 ? "gol" : "goles"}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        )}
      </section>

      <Panel>
        {!user ? (
          <p className="text-sm text-zinc-700">
            <Link href="/login" className="font-semibold text-grass underline underline-offset-4">
              Inicia sesión
            </Link>{" "}
            o{" "}
            <Link
              href="/registro/equipo"
              className="font-semibold text-grass underline underline-offset-4"
            >
              registra tu equipo
            </Link>{" "}
            para solicitar inscripción.
          </p>
        ) : !team ? (
          <p className="text-sm text-zinc-600">Tu cuenta no tiene un equipo asociado.</p>
        ) : existingRegistrationStatus ? (
          <p className="text-sm text-zinc-700">
            Tu equipo ya tiene una solicitud:{" "}
            <strong className="text-forest">
              {registrationStatusLabel(existingRegistrationStatus)}
            </strong>
          </p>
        ) : canRequestRegistration(tournament.status) ? (
          <RequestRegistrationButton teamId={team.id} tournamentId={tournament.id} />
        ) : (
          <p className="text-sm text-zinc-600">
            Este torneo no acepta inscripciones en este momento.
          </p>
        )}
      </Panel>
    </main>
  );
}
