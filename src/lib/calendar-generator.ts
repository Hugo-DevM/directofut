export function assertCanGenerateSchedule(params: {
  existingMatchCount: number;
  confirmedRegistrationCount: number;
}): string | null {
  if (params.existingMatchCount > 0) {
    return "Ya existen partidos para este torneo — no se puede generar el calendario automáticamente de nuevo.";
  }

  if (params.confirmedRegistrationCount < 2) {
    return "Se necesitan al menos 2 equipos confirmados (aprobados o pagados) para generar el calendario.";
  }

  return null;
}

export type GeneratedMatch = {
  round: number;
  homeRegistrationId: string;
  awayRegistrationId: string;
};

export function generateRoundRobinRounds(
  registrationIds: string[],
  doubleRound: boolean,
): GeneratedMatch[] {
  const ids: (string | null)[] = [...registrationIds];
  if (ids.length % 2 !== 0) {
    ids.push(null);
  }

  const n = ids.length;
  const roundsCount = n - 1;
  const rounds: GeneratedMatch[] = [];
  let arr = [...ids];

  for (let r = 0; r < roundsCount; r++) {
    const roundNumber = r + 1;
    for (let i = 0; i < n / 2; i++) {
      const home = arr[i];
      const away = arr[n - 1 - i];
      if (home !== null && away !== null) {
        rounds.push({
          round: roundNumber,
          homeRegistrationId: home,
          awayRegistrationId: away,
        });
      }
    }
    arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)];
  }

  if (doubleRound) {
    const secondLeg = rounds.map((match) => ({
      round: match.round + roundsCount,
      homeRegistrationId: match.awayRegistrationId,
      awayRegistrationId: match.homeRegistrationId,
    }));
    rounds.push(...secondLeg);
  }

  return rounds;
}

export type KnockoutMatch = {
  homeRegistrationId: string;
  awayRegistrationId: string;
};

export function generateKnockoutFirstRound(
  registrationIds: string[],
): KnockoutMatch[] {
  const pairs: KnockoutMatch[] = [];

  for (let i = 0; i + 1 < registrationIds.length; i += 2) {
    pairs.push({
      homeRegistrationId: registrationIds[i],
      awayRegistrationId: registrationIds[i + 1],
    });
  }

  return pairs;
}
