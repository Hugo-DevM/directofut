export type StandingRow = {
  name: string;
  pts: number;
  dif: number;
  live?: boolean;
};

/** Misma fórmula que directofut-landing.dc.html: Local/Visita se mueven con los goles. */
export function computeStandings(goals: number): StandingRow[] {
  const rows: StandingRow[] = [
    { name: "Equipo C", pts: 10, dif: 4 },
    { name: "Local", pts: goals ? 12 : 10, dif: 3 + goals, live: true },
    { name: "Visita", pts: goals ? 8 : 9, dif: 2 - goals, live: true },
    { name: "Equipo D", pts: 5, dif: -3 },
  ];
  return rows.sort((a, b) => b.pts - a.pts || b.dif - a.dif);
}

export function formatDif(n: number) {
  return (n > 0 ? "+" : "") + n;
}
