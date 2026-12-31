import { describe, expect, it } from "vitest";

import {
  assertCanGenerateSchedule,
  generateKnockoutFirstRound,
  generateRoundRobinRounds,
} from "./calendar-generator";

function pairKey(a: string, b: string) {
  return [a, b].sort().join("-");
}

describe("generateRoundRobinRounds", () => {
  it("genera todos los pares exactamente una vez con número par de equipos (1 vuelta)", () => {
    const teams = ["A", "B", "C", "D"];
    const matches = generateRoundRobinRounds(teams, false);

    expect(matches).toHaveLength(6); // C(4,2)
    expect(new Set(matches.map((m) => m.round)).size).toBe(3); // n-1 rondas

    const seenPairs = new Set(
      matches.map((m) => pairKey(m.homeRegistrationId, m.awayRegistrationId)),
    );
    expect(seenPairs.size).toBe(6);

    for (const round of [1, 2, 3]) {
      const teamsInRound = matches
        .filter((m) => m.round === round)
        .flatMap((m) => [m.homeRegistrationId, m.awayRegistrationId]);
      expect(new Set(teamsInRound).size).toBe(teamsInRound.length);
    }
  });

  it("maneja descansos con número impar de equipos (RF-034): cada equipo descansa exactamente una vez", () => {
    const teams = ["A", "B", "C"];
    const matches = generateRoundRobinRounds(teams, false);

    expect(matches).toHaveLength(3); // C(3,2)
    const rounds = new Set(matches.map((m) => m.round));
    expect(rounds.size).toBe(3); // con el descanso virtual, n'=4 -> 3 rondas

    for (const round of rounds) {
      const playing = matches
        .filter((m) => m.round === round)
        .flatMap((m) => [m.homeRegistrationId, m.awayRegistrationId]);
      expect(playing).toHaveLength(2); // solo un partido real por ronda
    }

    const restCounts = new Map<string, number>();
    for (const team of teams) restCounts.set(team, 0);
    for (const round of rounds) {
      const playing = new Set(
        matches
          .filter((m) => m.round === round)
          .flatMap((m) => [m.homeRegistrationId, m.awayRegistrationId]),
      );
      for (const team of teams) {
        if (!playing.has(team)) {
          restCounts.set(team, (restCounts.get(team) ?? 0) + 1);
        }
      }
    }
    for (const team of teams) {
      expect(restCounts.get(team)).toBe(1);
    }
  });

  it("duplica las rondas de ida con local/visitante invertido a dos vueltas", () => {
    const teams = ["A", "B", "C", "D"];
    const oneRound = generateRoundRobinRounds(teams, false);
    const twoRounds = generateRoundRobinRounds(teams, true);

    expect(twoRounds).toHaveLength(oneRound.length * 2);

    const secondLeg = twoRounds.slice(oneRound.length);
    for (let i = 0; i < oneRound.length; i++) {
      expect(secondLeg[i].homeRegistrationId).toBe(oneRound[i].awayRegistrationId);
      expect(secondLeg[i].awayRegistrationId).toBe(oneRound[i].homeRegistrationId);
      expect(secondLeg[i].round).toBe(oneRound[i].round + 3);
    }
  });

  it("retorna lista vacía con un solo equipo", () => {
    expect(generateRoundRobinRounds(["A"], false)).toEqual([]);
  });
});

describe("assertCanGenerateSchedule", () => {
  it("rechaza si ya existen partidos", () => {
    expect(
      assertCanGenerateSchedule({ existingMatchCount: 1, confirmedRegistrationCount: 4 }),
    ).toMatch(/ya existen partidos/i);
  });

  it("rechaza con menos de 2 equipos confirmados", () => {
    expect(
      assertCanGenerateSchedule({ existingMatchCount: 0, confirmedRegistrationCount: 1 }),
    ).toMatch(/al menos 2 equipos/i);
  });

  it("permite generar con 0 partidos y al menos 2 equipos confirmados", () => {
    expect(
      assertCanGenerateSchedule({ existingMatchCount: 0, confirmedRegistrationCount: 2 }),
    ).toBeNull();
  });
});

describe("generateKnockoutFirstRound", () => {
  it("empareja secuencialmente con número par de equipos", () => {
    const pairs = generateKnockoutFirstRound(["A", "B", "C", "D"]);
    expect(pairs).toEqual([
      { homeRegistrationId: "A", awayRegistrationId: "B" },
      { homeRegistrationId: "C", awayRegistrationId: "D" },
    ]);
  });

  it("deja al último equipo sin partido (descansa) si el número es impar", () => {
    const pairs = generateKnockoutFirstRound(["A", "B", "C"]);
    expect(pairs).toEqual([{ homeRegistrationId: "A", awayRegistrationId: "B" }]);
  });

  it("retorna lista vacía con menos de dos equipos", () => {
    expect(generateKnockoutFirstRound(["A"])).toEqual([]);
    expect(generateKnockoutFirstRound([])).toEqual([]);
  });
});
