import { notFound } from "next/navigation";

import { TeamCrest } from "@/components/panel/crest";
import { EmptyVoid, PanelCard, PanelPageHeading } from "@/components/panel/layout";
import { teamColors, teamInitials } from "@/lib/panel/crest";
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
      <PanelPageHeading eyebrow={tournament.name} title="Tabla de posiciones" />

      <TournamentTabs slug={slug} active="tabla" />

      {standings.length === 0 ? (
        <EmptyVoid title="Aún sin resultados" description="La tabla se llena en cuanto se capture el primer marcador." />
      ) : (
        <PanelCard className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b-2 border-zinc-300 text-base font-semibold text-zinc-600">
                <th className="py-3 pr-3 pl-6">Equipo</th>
                <th className="px-2">PJ</th>
                <th className="px-2">PG</th>
                <th className="px-2">PE</th>
                <th className="px-2">PP</th>
                <th className="px-2">GF</th>
                <th className="px-2">GC</th>
                <th className="px-2">DIF</th>
                <th className="px-2 pr-6">PTS</th>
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
                  <td className="px-2">{row.won}</td>
                  <td className="px-2">{row.drawn}</td>
                  <td className="px-2">{row.lost}</td>
                  <td className="px-2">{row.goalsFor}</td>
                  <td className="px-2">{row.goalsAgainst}</td>
                  <td className="px-2">{row.goalDifference}</td>
                  <td className="px-2 pr-6 font-extrabold">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </PanelCard>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">Goleadores</h2>
        {topScorers.length === 0 ? (
          <EmptyVoid title="Aún sin goles registrados" />
        ) : (
          <PanelCard className="p-0">
            <ol className="divide-y divide-zinc-200">
              {topScorers.map((row, index) => (
                <li key={row.playerId} className="flex items-center justify-between px-6 py-3">
                  <span className="font-extrabold">
                    {index + 1}. {row.playerName}
                  </span>
                  <span className="font-mono text-zinc-600">
                    {row.goals} {row.goals === 1 ? "gol" : "goles"}
                  </span>
                </li>
              ))}
            </ol>
          </PanelCard>
        )}
      </section>
    </div>
  );
}
