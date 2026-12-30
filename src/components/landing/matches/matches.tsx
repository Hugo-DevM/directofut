"use client";

import { SectionKicker } from "../section-kicker";
import { TeamCrest } from "./team-crest";
import { TEAMS, type Team } from "./teams";
import { computeStandings, formatDif } from "./standings";
import { useGoals } from "../goals-provider";

const STATIC_CARDS: {
  day: string;
  tag: string;
  tagBg: string;
  tagFg: string;
  a: Team;
  b: Team;
  x: string;
  y: string;
}[] = [
  {
    day: "Jornada 4",
    tag: "Final",
    tagBg: "#09090b",
    tagFg: "#ffffff",
    a: TEAMS.C,
    b: TEAMS.D,
    x: "3",
    y: "2",
  },
  {
    day: "Jornada 4",
    tag: "Final",
    tagBg: "#09090b",
    tagFg: "#ffffff",
    a: TEAMS.E,
    b: TEAMS.F,
    x: "1",
    y: "1",
  },
  {
    day: "Jornada 6",
    tag: "Por jugar",
    tagBg: "#ffffff",
    tagFg: "#09090b",
    a: TEAMS.L,
    b: TEAMS.C,
    x: "20:00",
    y: "Mar",
  },
];

const STATIC_ROWS: { day: string; hour: string; a: Team; b: Team; s: string }[] = [
  { day: "Mar", hour: "21:00", a: TEAMS.C, b: TEAMS.D, s: "Cancha 2" },
  { day: "Mié", hour: "20:00", a: TEAMS.E, b: TEAMS.F, s: "Cancha 1" },
  { day: "Mié", hour: "21:00", a: TEAMS.V, b: TEAMS.C, s: "Cancha 2" },
  { day: "Jue", hour: "20:00", a: TEAMS.D, b: TEAMS.E, s: "Cancha 1" },
];

type Card = {
  day: string;
  tag: string;
  tagBg: string;
  tagFg: string;
  a: Team;
  b: Team;
  x: string;
  y: string;
};

type Row = { day: string; hour: string; a: Team; b: Team; s: string };

function MatchCard({ card }: { card: Card }) {
  return (
    <div className="w-[78%] shrink-0 snap-start rounded-2xl bg-surface p-4.5 sm:w-[320px] lg:w-auto lg:shrink lg:snap-none">
      <div className="flex items-center justify-between text-base font-semibold">
        <span>{card.day}</span>
        <span
          className="rounded-full px-3.5 py-1.5"
          style={{ background: card.tagBg, color: card.tagFg }}
        >
          {card.tag}
        </span>
      </div>
      <div className="flex items-center justify-around py-6.5 text-center font-bold">
        <span className="flex flex-col items-center gap-2">
          <TeamCrest letter={card.a.code} bg={card.a.crest} fg={card.a.ink} />
          {card.a.name}
        </span>
        <span className="text-zinc-600">vs</span>
        <span className="flex flex-col items-center gap-2">
          <TeamCrest letter={card.b.code} bg={card.b.crest} fg={card.b.ink} />
          {card.b.name}
        </span>
      </div>
      <div className="font-mono grid grid-cols-2 gap-2 text-center text-[30px] leading-[60px] font-semibold">
        <span className="rounded-xl bg-white">{card.x}</span>
        <span className="rounded-xl bg-white">{card.y}</span>
      </div>
    </div>
  );
}

function MatchRow({ row, index }: { row: Row; index: number }) {
  return (
    <div
      className="box-border flex min-h-[76px] flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl px-6 py-3.5 font-bold"
      style={{ background: index % 2 ? "transparent" : "#f1f1f2" }}
    >
      <span className="flex-[0_0_44px]">{row.day}</span>
      <span className="font-mono flex-[0_0_72px] font-semibold">
        {row.hour}
      </span>
      <span className="flex min-w-0 flex-[1_1_300px] flex-wrap items-center gap-3">
        <TeamCrest letter={row.a.code} bg={row.a.crest} fg={row.a.ink} size={36} />
        {row.a.name}
        <span className="font-medium text-zinc-600">vs</span>
        <TeamCrest letter={row.b.code} bg={row.b.crest} fg={row.b.ink} size={36} />
        {row.b.name}
      </span>
      <span className="ml-auto flex-none pl-3 text-right">{row.s}</span>
    </div>
  );
}

export function Matches() {
  const { goals } = useGoals();

  const cards: Card[] = [
    {
      day: "Jornada 5",
      tag: "En juego",
      tagBg: "#ffb224",
      tagFg: "#2b1800",
      a: TEAMS.L,
      b: TEAMS.V,
      x: String(goals),
      y: "0",
    },
    ...STATIC_CARDS,
  ];

  const rows: Row[] = [
    { day: "Mar", hour: "20:00", a: TEAMS.L, b: TEAMS.V, s: `${goals} - 0` },
    ...STATIC_ROWS,
  ];

  const standings = computeStandings(goals);

  return (
    <section id="partidos" className="px-4 pb-26 sm:px-8 md:px-16">
      <SectionKicker n={2} label="Partidos" />
      <h2 className="font-display my-[72px] ml-0 text-[clamp(38px,5.2vw,76px)] leading-[0.94] font-extrabold tracking-[-0.025em] uppercase md:ml-[clamp(0px,7vw,100px)]">
        Próximos y
        <br />
        últimos partidos
      </h2>
      <div className="mb-4.5 flex flex-wrap justify-between gap-x-10 gap-y-2">
        <strong className="text-[22px]">Partidos destacados</strong>
        <span className="text-zinc-600">Equipos y marcadores de ejemplo</span>
      </div>
      <div className="mb-14 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-[repeat(auto-fit,minmax(min(270px,100%),1fr))] lg:overflow-visible lg:pb-0">
        {cards.map((card, i) => (
          <MatchCard key={i} card={card} />
        ))}
      </div>
      <div className="flex flex-wrap items-start gap-x-8 gap-y-10">
        <div className="min-w-0 flex-[999_1_600px] space-y-0">
          {rows.map((row, i) => (
            <MatchRow key={i} row={row} index={i} />
          ))}
        </div>
        <div className="box-border flex-[1_1_320px] rounded-2xl bg-surface px-6 pt-3.5 pb-5">
          <div className="grid grid-cols-[32px_minmax(0,1fr)_52px_52px] py-3 text-base font-semibold text-zinc-600">
            <span>#</span>
            <span>Tabla</span>
            <span className="text-right">Dif.</span>
            <span className="text-right">Pts.</span>
          </div>
          {standings.map((row, i) => (
            <div
              key={row.name}
              className="grid grid-cols-[32px_minmax(0,1fr)_52px_52px] border-t border-zinc-300 py-4 text-[19px]"
              style={{ fontWeight: row.live ? 800 : 500 }}
            >
              <span className="font-mono font-semibold">{i + 1}</span>
              <span>{row.name}</span>
              <span className="font-mono text-right font-semibold">
                {formatDif(row.dif)}
              </span>
              <span className="font-mono text-right font-semibold">
                {row.pts}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
