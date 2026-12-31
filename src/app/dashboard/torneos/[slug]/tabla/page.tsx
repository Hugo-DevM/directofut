import { notFound } from "next/navigation";

import { EmptyState, Panel } from "@/components/dashboard/ui";
import { createClient } from "@/lib/supabase/server";
import { computeStandings, computeTopScorers } from "@/lib/standings";

import { TournamentTabs } from "../tournament-tabs";

export const instant = false;

type TeamRef = { id: string; teams: { name: string } | null };
type PlayerRef = { id: string; first_name: string; last_name: string };

export default async function StandingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, name, points_win, points_draw, points_loss, use_head_to_head_tiebreaker")
    .eq("slug", slug)
    .maybeSingle();

  if (!tournament) {
    notFound();
  }

  const [{ data: registrations }, { data: matches }, { data: goals }] =
    await Promise.all([
      supabase
        .from("team_tournament_registrations")
        .select("id, teams(name)")
        .eq("tournament_id", tournament.id),
      supabase
        .from("matches")
        .select("home_registration_id, away_registration_id, status, home_score, away_score")
        .eq("tournament_id", tournament.id),
      supabase
        .from("match_goals")
        .select("player_id, players(id, first_name, last_name), matches!inner(tournament_id)")
        .eq("matches.tournament_id", tournament.id),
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

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-xs font-semibold tracking-wide text-grass uppercase">
          {tournament.name}
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
          Tabla de posiciones
        </h1>
      </div>

      <TournamentTabs slug={slug} active="tabla" />

      {standings.length === 0 ? (
        <EmptyState>Aún sin resultados.</EmptyState>
      ) : (
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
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
                  <td className="py-3 pr-3 pl-5 font-sans font-semibold text-forest">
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

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Goleadores
        </h2>
        {topScorers.length === 0 ? (
          <EmptyState>Aún sin goles registrados.</EmptyState>
        ) : (
          <Panel className="p-0">
            <ol className="divide-y divide-zinc-100 text-sm">
              {topScorers.map((row, index) => (
                <li
                  key={row.playerId}
                  className="flex items-center justify-between px-5 py-2.5"
                >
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
    </div>
  );
}
