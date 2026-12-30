"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Play } from "@phosphor-icons/react/dist/ssr";
import { CtaButton } from "./site-header";
import { useGoals } from "./goals-provider";

const STEPS = ["Registra tu liga", "Invita a los equipos", "Juega la jornada"];
const VALUE_CHIPS = [
  "Se comparte por WhatsApp",
  "Sin apps que instalar",
  "Tabla y goleo en vivo",
];

export function Hero() {
  const { goals } = useGoals();
  const [step, setStep] = useState(1);
  const prev = () => setStep((s) => (s + 2) % STEPS.length);
  const next = () => setStep((s) => (s + 1) % STEPS.length);

  return (
    <div className="flex flex-1 flex-col justify-center">
      <div className="lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start lg:gap-10 xl:gap-14">
        <div>
          <h1 className="font-display m-0 text-[clamp(44px,5.2vw,88px)] leading-[0.92] font-extrabold tracking-[-0.03em] text-zinc-950 uppercase">
            <span className="flex flex-wrap items-center gap-3.5 whitespace-normal sm:whitespace-nowrap">
              <span>Saca tu liga</span>
              <span className="font-sans text-base leading-[1.15] font-semibold tracking-normal normal-case">
                rol, tabla
                <br />y goleo
              </span>
            </span>
            <span className="ml-0 flex flex-wrap items-center gap-3.5 whitespace-normal sm:whitespace-nowrap md:ml-[clamp(0px,6vw,80px)]">
              <span>del grupo</span>
            </span>
            <span className="ml-0 flex flex-wrap items-center gap-3.5 whitespace-normal sm:whitespace-nowrap md:ml-[clamp(0px,1.5vw,20px)]">
              <span>de WhatsApp</span>
              <span className="font-sans text-base leading-[1.15] font-semibold tracking-normal normal-case">
                todo en
                <br />
                un enlace
              </span>
            </span>
          </h1>

          <div className="mt-10 ml-0 flex flex-wrap items-center gap-x-6 gap-y-3.5 md:ml-[clamp(0px,6vw,80px)]">
            <CtaButton href="#precio">Registrar mi liga</CtaButton>
            <a
              href="#captura"
              className="inline-flex min-h-[50px] items-center gap-3 font-bold"
            >
              <span
                aria-hidden
                className="flex h-11 w-11 items-center justify-center rounded-full bg-surface"
              >
                <Play aria-hidden weight="fill" size={18} />
              </span>
              Ver cómo se captura
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-stretch gap-6 lg:mt-0 lg:flex-nowrap lg:gap-4 xl:gap-6">
          <div className="box-border flex min-h-[260px] w-full max-w-[440px] flex-1 flex-col justify-between rounded-2xl bg-surface p-6 lg:max-w-none lg:min-h-0 lg:p-5">
            <div className="font-mono text-[clamp(48px,8vw,112px)] leading-[0.9] font-semibold tracking-[-0.08em] text-grass">
              {goals}-0
            </div>
            <div>
              <strong className="text-[22px] leading-tight">
                Vamos empezando
              </strong>
              <p className="mt-1.5 text-zinc-600">
                Aún no hay ligas dentro. La tuya puede ser la primera de la
                bahía.
              </p>
            </div>
          </div>

          <div className="relative box-border flex min-h-[260px] w-full max-w-[500px] flex-1 flex-col justify-between overflow-hidden rounded-2xl bg-surface p-6 lg:max-w-none lg:min-h-0 lg:p-5">
            <svg
              aria-hidden
              viewBox="0 0 300 300"
              className="pointer-events-none absolute top-0 right-2 hidden h-full sm:block"
              fill="none"
              stroke="#a1a1aa"
              strokeWidth={2}
              strokeDasharray="4 7"
            >
              <circle cx={150} cy={150} r={146} />
            </svg>

            <button
              type="button"
              onClick={prev}
              aria-label="Paso anterior"
              className="relative flex h-[46px] w-[46px] items-center justify-center self-start rounded-full border-0 bg-white p-0 text-zinc-950"
            >
              <ArrowUp aria-hidden weight="bold" size={18} />
            </button>

            <div className="relative flex flex-col gap-3 sm:gap-1.5">
              {STEPS.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(i)}
                  className="flex min-h-11 items-start gap-2.5 border-0 bg-transparent p-0 text-left leading-[1.15] sm:items-center"
                  style={{
                    marginLeft: i === step ? 0 : "clamp(14px,4vw,26px)",
                    fontSize: i === step ? "clamp(17px,4.5vw,20px)" : "clamp(14px,3.8vw,16px)",
                    fontWeight: i === step ? 800 : 500,
                    color: i === step ? "#09090b" : "#71717a",
                  }}
                >
                  <span>{i + 1}.</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={next}
              aria-label="Paso siguiente"
              className="relative flex h-[46px] w-[46px] items-center justify-center self-start rounded-full border-0 bg-white p-0 text-zinc-950"
            >
              <ArrowDown aria-hidden weight="bold" size={18} />
            </button>
          </div>
        </div>
      </div>

      <div
        aria-label={VALUE_CHIPS.join(" · ")}
        className="mt-14 w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_32px,black_calc(100%-32px),transparent)] sm:mt-20 lg:mt-28"
      >
        <div className="tape flex w-max items-center gap-3" aria-hidden>
          {Array.from({ length: 6 }).map((_, set) => (
            <span key={set} className="flex items-center gap-3 pr-3">
              {VALUE_CHIPS.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full bg-surface px-4 py-2 text-base font-semibold whitespace-nowrap text-zinc-700"
                >
                  {chip}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
