import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { computeStandings, computeTopScorers } from "@/lib/standings";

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
    <div className="flex flex-col gap-10">
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        Tabla de posiciones — {tournament.name}
      </h1>

      <section className="overflow-x-auto">
        {standings.length === 0 ? (
          <p className="text-sm text-[var(--foreground)]/60">
            Aún sin resultados.
          </p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase text-[var(--foreground)]/60">
                <th className="py-2 pr-3">Equipo</th>
                <th className="px-2">PJ</th>
                <th className="px-2">PG</th>
                <th className="px-2">PE</th>
                <th className="px-2">PP</th>
                <th className="px-2">GF</th>
                <th className="px-2">GC</th>
                <th className="px-2">DIF</th>
                <th className="px-2">PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => (
                <tr key={row.registrationId} className="border-b border-black/5">
                  <td className="py-2 pr-3 font-medium">{row.teamName}</td>
                  <td className="px-2">{row.played}</td>
                  <td className="px-2">{row.won}</td>
                  <td className="px-2">{row.drawn}</td>
                  <td className="px-2">{row.lost}</td>
                  <td className="px-2">{row.goalsFor}</td>
                  <td className="px-2">{row.goalsAgainst}</td>
                  <td className="px-2">{row.goalDifference}</td>
                  <td className="px-2 font-semibold">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl text-[var(--color-forest)]">
          Goleadores
        </h2>
        {topScorers.length === 0 ? (
          <p className="text-sm text-[var(--foreground)]/60">
            Aún sin goles registrados.
          </p>
        ) : (
          <ol className="flex flex-col gap-1 text-sm">
            {topScorers.map((row) => (
              <li key={row.playerId}>
                {row.playerName} — {row.goals}{" "}
                {row.goals === 1 ? "gol" : "goles"}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
