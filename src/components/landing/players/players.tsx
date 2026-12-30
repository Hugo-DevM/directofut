"use client";

import { useState } from "react";
import { SectionKicker } from "../section-kicker";
import { Jersey } from "./jersey";
import { useGoals } from "../goals-provider";

const FILTERS = ["Todos", "Portero", "Defensa", "Medio", "Delantero"];

const BASE_KIT = [
  { article: "El", position: "Portero", number: 1, shirt: "#ffb224", ink: "#2b1800", goals: 0 },
  { article: "La", position: "Defensa", number: 4, shirt: "#09090b", ink: "#ffffff", goals: 0 },
  { article: "El", position: "Medio", number: 8, shirt: "#0f7a3d", ink: "#ffffff", goals: 2 },
] as const;

export function Players() {
  const { goals } = useGoals();
  const [pos, setPos] = useState(0);
  const KIT = [
    ...BASE_KIT,
    {
      article: "El",
      position: "Delantero",
      number: 10,
      shirt: "#0b3a22",
      ink: "#ffb224",
      goals,
    },
  ];

  return (
    <section id="jugadores" className="px-4 sm:px-8 md:px-16">
      <SectionKicker n={3} label="Jugadores" />
      <div className="my-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <h2 className="font-display m-0 ml-0 text-[clamp(38px,5.2vw,76px)] leading-[0.94] font-extrabold tracking-[-0.025em] uppercase md:ml-[clamp(0px,7vw,100px)]">
          Cada quien
          <br />
          con su número
        </h2>
        <div
          role="group"
          aria-label="Filtrar por posición"
          className="flex flex-wrap gap-2"
        >
          {FILTERS.map((label, i) => {
            const active = pos === i;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setPos(i)}
                aria-pressed={active}
                className="min-h-[46px] rounded-full border border-zinc-300 px-5 text-[17px] font-bold"
                style={{
                  background: active ? "#09090b" : "#ffffff",
                  color: active ? "#ffffff" : "#09090b",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(270px,100%),1fr))]">
        {KIT.map((k, i) => (
          <div
            key={k.position}
            className="fade border-l border-zinc-300 px-6 pt-2"
            style={{ opacity: pos === 0 || pos === i + 1 ? 1 : 0.18 }}
          >
            <div className="font-display text-[34px] leading-[1.05] font-extrabold tracking-[-0.015em] uppercase">
              <span className="font-normal">{k.article}</span> {k.position}
            </div>
            <div className="my-4.5 mb-8 flex gap-9">
              <span>
                <span className="text-zinc-600">Número</span>
                <br />
                <strong className="font-mono text-[22px] font-semibold">
                  {k.number}
                </strong>
              </span>
              <span>
                <span className="text-zinc-600">Goles</span>
                <br />
                <strong className="font-mono text-[22px] font-semibold">
                  {k.goals}
                </strong>
              </span>
            </div>
            <Jersey shirt={k.shirt} ink={k.ink} number={k.number} />
          </div>
        ))}
      </div>
    </section>
  );
}
