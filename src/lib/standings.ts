export type StandingsMatch = {
  homeRegistrationId: string;
  awayRegistrationId: string;
  status: string;
  homeScore: number | null;
  awayScore: number | null;
};

export type PointsConfig = {
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
};

export type StandingsRow = {
  registrationId: string;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
};

export type StandingsOptions = {
  useHeadToHead?: boolean;
};

export function computeStandings(
  matches: StandingsMatch[],
  teamNames: Map<string, string>,
  pointsConfig: PointsConfig,
  options: StandingsOptions = {},
): StandingsRow[] {
  const rows = new Map<string, StandingsRow>();

  function rowFor(registrationId: string): StandingsRow {
    let row = rows.get(registrationId);
    if (!row) {
      row = {
        registrationId,
        teamName: teamNames.get(registrationId) ?? "Equipo sin nombre",
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      };
      rows.set(registrationId, row);
    }
    return row;
  }

  function applyResult(
    registrationId: string,
    goalsFor: number,
    goalsAgainst: number,
  ) {
    const row = rowFor(registrationId);
    row.played += 1;
    row.goalsFor += goalsFor;
    row.goalsAgainst += goalsAgainst;
    row.goalDifference = row.goalsFor - row.goalsAgainst;

    if (goalsFor > goalsAgainst) {
      row.won += 1;
      row.points += pointsConfig.pointsWin;
    } else if (goalsFor === goalsAgainst) {
      row.drawn += 1;
      row.points += pointsConfig.pointsDraw;
    } else {
      row.lost += 1;
      row.points += pointsConfig.pointsLoss;
    }
  }

  for (const match of matches) {
    if (
      match.status !== "jugado" ||
      match.homeScore === null ||
      match.awayScore === null
    ) {
      continue;
    }

    applyResult(match.homeRegistrationId, match.homeScore, match.awayScore);
    applyResult(match.awayRegistrationId, match.awayScore, match.homeScore);
  }

  const sorted = Array.from(rows.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) {
      return b.goalDifference - a.goalDifference;
    }
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.teamName.localeCompare(b.teamName);
  });

  if (!options.useHeadToHead) {
    return sorted;
  }

  return applyHeadToHeadTiebreak(sorted, matches, pointsConfig);
}

function applyHeadToHeadTiebreak(
  sorted: StandingsRow[],
  matches: StandingsMatch[],
  pointsConfig: PointsConfig,
): StandingsRow[] {
  const result: StandingsRow[] = [];
  let i = 0;

  while (i < sorted.length) {
    let j = i + 1;
    while (
      j < sorted.length &&
      sorted[j].points === sorted[i].points &&
      sorted[j].goalDifference === sorted[i].goalDifference &&
      sorted[j].goalsFor === sorted[i].goalsFor
    ) {
      j++;
    }

    const group = sorted.slice(i, j);

    if (group.length === 1) {
      result.push(group[0]);
    } else {
      const groupIds = new Set(group.map((row) => row.registrationId));
      const subsetMatches = matches.filter(
        (match) =>
          groupIds.has(match.homeRegistrationId) &&
          groupIds.has(match.awayRegistrationId),
      );
      const groupTeamNames = new Map(
        group.map((row) => [row.registrationId, row.teamName]),
      );
      const miniStandings = computeStandings(subsetMatches, groupTeamNames, pointsConfig);
      const miniOrder = new Map(
        miniStandings.map((row, index) => [row.registrationId, index]),
      );

      const orderedGroup = [...group].sort((a, b) => {
        const orderA = miniOrder.get(a.registrationId);
        const orderB = miniOrder.get(b.registrationId);
        if (orderA !== undefined && orderB !== undefined && orderA !== orderB) {
          return orderA - orderB;
        }
        if (orderA !== undefined && orderB === undefined) return -1;
        if (orderA === undefined && orderB !== undefined) return 1;
        return a.teamName.localeCompare(b.teamName);
      });

      result.push(...orderedGroup);
    }

    i = j;
  }

  return result;
}

export type StandingsGoal = {
  playerId: string | null;
};

export type TopScorerRow = {
  playerId: string;
  playerName: string;
  goals: number;
};

export function computeTopScorers(
  goals: StandingsGoal[],
  playerNames: Map<string, string>,
): TopScorerRow[] {
  const rows = new Map<string, TopScorerRow>();

  for (const goal of goals) {
    if (!goal.playerId) {
      continue;
    }

    let row = rows.get(goal.playerId);
    if (!row) {
      row = {
        playerId: goal.playerId,
        playerName: playerNames.get(goal.playerId) ?? "Jugador",
        goals: 0,
      };
      rows.set(goal.playerId, row);
    }
    row.goals += 1;
  }

  return Array.from(rows.values()).sort((a, b) => {
    if (b.goals !== a.goals) return b.goals - a.goals;
    return a.playerName.localeCompare(b.playerName);
  });
}
