import { describe, expect, it } from "vitest";

import { computeStandings, computeTopScorers } from "./standings";

const POINTS = { pointsWin: 3, pointsDraw: 1, pointsLoss: 0 };

describe("computeStandings", () => {
  it("retorna tabla vacía si no hay partidos jugados", () => {
    expect(computeStandings([], new Map(), POINTS)).toEqual([]);
  });

  it("ignora partidos sin jugar o sin marcador", () => {
    const rows = computeStandings(
      [
        {
          homeRegistrationId: "a",
          awayRegistrationId: "b",
          status: "programado",
          homeScore: null,
          awayScore: null,
        },
        {
          homeRegistrationId: "a",
          awayRegistrationId: "b",
          status: "jugado",
          homeScore: null,
          awayScore: 2,
        },
      ],
      new Map([
        ["a", "Capibaras"],
        ["b", "Halcones"],
      ]),
      POINTS,
    );

    expect(rows).toEqual([]);
  });

  it("ordena por puntos, luego diferencia de goles, luego goles a favor", () => {
    const names = new Map([
      ["a", "Capibaras"],
      ["b", "Halcones"],
      ["c", "Tigres"],
    ]);

    const rows = computeStandings(
      [
        {
          homeRegistrationId: "a",
          awayRegistrationId: "b",
          status: "jugado",
          homeScore: 3,
          awayScore: 1,
        },
        {
          homeRegistrationId: "b",
          awayRegistrationId: "c",
          status: "jugado",
          homeScore: 2,
          awayScore: 2,
        },
        {
          homeRegistrationId: "c",
          awayRegistrationId: "a",
          status: "jugado",
          homeScore: 0,
          awayScore: 1,
        },
      ],
      names,
      POINTS,
    );

    expect(rows.map((r) => r.teamName)).toEqual([
      "Capibaras",
      "Tigres",
      "Halcones",
    ]);
    expect(rows[0]).toMatchObject({
      played: 2,
      won: 2,
      drawn: 0,
      lost: 0,
      goalsFor: 4,
      goalsAgainst: 1,
      goalDifference: 3,
      points: 6,
    });
    expect(rows[1]).toMatchObject({ points: 1, goalDifference: -1 });
    expect(rows[2]).toMatchObject({ points: 1, goalDifference: -2 });
  });

  it("desempata por nombre de equipo cuando todo lo demás es igual", () => {
    const names = new Map([
      ["b", "Halcones"],
      ["a", "Capibaras"],
    ]);

    const rows = computeStandings(
      [
        {
          homeRegistrationId: "b",
          awayRegistrationId: "a",
          status: "jugado",
          homeScore: 1,
          awayScore: 1,
        },
      ],
      names,
      POINTS,
    );

    expect(rows.map((r) => r.teamName)).toEqual(["Capibaras", "Halcones"]);
  });

  it("sin desempate por enfrentamiento directo, dos equipos empatados quedan por nombre", () => {
    const names = new Map([
      ["b", "Halcones"],
      ["a", "Capibaras"],
    ]);
    const matches = [
      {
        homeRegistrationId: "a",
        awayRegistrationId: "b",
        status: "jugado",
        homeScore: 2,
        awayScore: 1,
      },
      {
        homeRegistrationId: "a",
        awayRegistrationId: "c",
        status: "jugado",
        homeScore: 1,
        awayScore: 1,
      },
      {
        homeRegistrationId: "b",
        awayRegistrationId: "c",
        status: "jugado",
        homeScore: 2,
        awayScore: 2,
      },
    ];
    names.set("c", "Tigres");

    const withoutH2H = computeStandings(matches, names, POINTS);
    // a y b quedan con los mismos puntos/dif/GF tras jugar contra c igual;
    // sin desempate activado, se ordenan por nombre (Capibaras < Halcones).
    const tiedNames = withoutH2H
      .filter((r) => r.points === withoutH2H[0].points)
      .map((r) => r.teamName);
    expect(tiedNames).toEqual([...tiedNames].sort());
  });

  it("con desempate por enfrentamiento directo activo, el ganador del cruce directo queda arriba", () => {
    // a y b terminan exactamente empatados en puntos/diferencia/goles a
    // favor (3 pts, dif 0, 1 GF cada uno) tras jugar contra c y d — pero a
    // le ganó a b en su cruce directo 1-0. Por nombre, "Capibaras" (b) iría
    // antes que "Halcones" (a); con el desempate activo debe invertirse.
    const names = new Map([
      ["a", "Halcones"],
      ["b", "Capibaras"],
      ["c", "Tigres"],
      ["d", "Águilas"],
    ]);
    const matches = [
      { homeRegistrationId: "a", awayRegistrationId: "b", status: "jugado", homeScore: 1, awayScore: 0 },
      { homeRegistrationId: "a", awayRegistrationId: "c", status: "jugado", homeScore: 0, awayScore: 1 },
      { homeRegistrationId: "b", awayRegistrationId: "d", status: "jugado", homeScore: 1, awayScore: 0 },
    ];

    const withoutH2H = computeStandings(matches, names, POINTS);
    const bBeforeAWithoutH2H =
      withoutH2H.findIndex((r) => r.registrationId === "b") <
      withoutH2H.findIndex((r) => r.registrationId === "a");
    expect(bBeforeAWithoutH2H).toBe(true); // desempate por nombre, sin la opción

    const withH2H = computeStandings(matches, names, POINTS, { useHeadToHead: true });
    const aBeforeBWithH2H =
      withH2H.findIndex((r) => r.registrationId === "a") <
      withH2H.findIndex((r) => r.registrationId === "b");
    expect(aBeforeBWithH2H).toBe(true); // a le ganó a b en su cruce directo
  });

  it("un partido cancelado con marcador no cuenta aunque tenga score", () => {
    const rows = computeStandings(
      [
        {
          homeRegistrationId: "a",
          awayRegistrationId: "b",
          status: "cancelado",
          homeScore: 3,
          awayScore: 0,
        },
      ],
      new Map([
        ["a", "Capibaras"],
        ["b", "Halcones"],
      ]),
      POINTS,
    );

    expect(rows).toEqual([]);
  });
});

describe("computeTopScorers", () => {
  it("ignora goles sin jugador identificado (autogol)", () => {
    const rows = computeTopScorers(
      [{ playerId: null }, { playerId: "p1" }],
      new Map([["p1", "Juan Pérez"]]),
    );

    expect(rows).toEqual([{ playerId: "p1", playerName: "Juan Pérez", goals: 1 }]);
  });

  it("suma goles por jugador y ordena desc, luego por nombre", () => {
    const rows = computeTopScorers(
      [
        { playerId: "p1" },
        { playerId: "p2" },
        { playerId: "p2" },
        { playerId: "p3" },
        { playerId: "p3" },
      ],
      new Map([
        ["p1", "Ana"],
        ["p2", "Beto"],
        ["p3", "Carla"],
      ]),
    );

    expect(rows.map((r) => r.playerName)).toEqual(["Beto", "Carla", "Ana"]);
    expect(rows[0].goals).toBe(2);
    expect(rows[2].goals).toBe(1);
  });

  it("retorna lista vacía sin goles", () => {
    expect(computeTopScorers([], new Map())).toEqual([]);
  });
});
