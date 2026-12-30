"use client";

import { useState } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { SectionKicker } from "./section-kicker";

const WHO = [
  { title: "Organizadores", desc: "Arman el rol y capturan resultados" },
  { title: "Capitanes", desc: "Inscriben a su equipo" },
  { title: "Jugadores", desc: "Ven su partido, su tabla y sus goles" },
  { title: "Árbitros", desc: "Reportan el marcador al silbatazo" },
];

export function Roles() {
  const [active, setActive] = useState(1);

  return (
    <section id="roles" className="pb-26">
      <div className="px-4 pb-14 sm:px-8 md:px-16">
        <SectionKicker n={5} label="Quién entra" />
      </div>
      {WHO.map((w, i) => {
        const on = i === active;
        return (
          <button
            key={w.title}
            type="button"
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            aria-label={`${w.title}: ${w.desc}`}
            className="block w-full overflow-hidden border-0 bg-transparent p-0 text-left text-zinc-950"
          >
            {on ? (
              <span className="block bg-zinc-950 text-zinc-50">
                <span className="tape flex min-h-[105px] w-max items-center">
                  {Array.from({ length: 6 }).map((_, m) => (
                    <span
                      key={m}
                      className="flex items-center gap-9 pr-9 whitespace-nowrap"
                    >
                      <span className="font-display text-[clamp(34px,3.6vw,52px)] leading-none font-extrabold uppercase">
                        {w.title}
                      </span>
                      <span className="flex text-amber">
                        <ArrowUpRight aria-hidden weight="bold" size={34} />
                      </span>
                      <span className="text-[22px] font-semibold">
                        {w.desc}
                      </span>
                      <span className="flex text-amber">
                        <ArrowUpRight aria-hidden weight="bold" size={34} />
                      </span>
                    </span>
                  ))}
                </span>
              </span>
            ) : (
              <span className="mx-4 flex min-h-[104px] flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-zinc-300 sm:mx-8 md:mx-16">
                <span className="font-display text-[clamp(34px,3.6vw,52px)] leading-none font-extrabold uppercase">
                  {w.title}
                </span>
                <span className="text-lg font-semibold">{w.desc}</span>
              </span>
            )}
          </button>
        );
      })}
    </section>
  );
}
