import { SoccerBallIcon } from "@phosphor-icons/react/dist/ssr";

export function AuthSidePanel() {
  return (
    <div className="relative hidden overflow-hidden bg-forest lg:flex lg:flex-col lg:justify-end lg:p-14 xl:p-16">
      <svg
        aria-hidden
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.14}
        strokeWidth={2}
      >
        <line x1="0" y1="400" x2="400" y2="400" />
        <circle cx="200" cy="400" r="112" />
        <circle cx="200" cy="400" r="3" fill="#ffffff" fillOpacity={0.14} stroke="none" />
        <rect x="64" y="-40" width="272" height="150" />
        <rect x="64" y="690" width="272" height="150" />
      </svg>

      <SoccerBallIcon
        aria-hidden
        weight="duotone"
        size={132}
        className="absolute top-[9%] right-[10%] text-amber opacity-95"
      />
      <SoccerBallIcon
        aria-hidden
        weight="fill"
        size={60}
        className="absolute top-[40%] left-[9%] text-white opacity-20"
      />
      <SoccerBallIcon
        aria-hidden
        weight="fill"
        size={40}
        className="absolute top-[58%] right-[16%] text-white opacity-15"
      />

      <div className="relative z-10 flex max-w-sm flex-col gap-3 text-white">
        <p className="font-display text-[clamp(28px,3vw,42px)] leading-[0.95] font-extrabold tracking-[-0.02em] uppercase">
          Tu liga,
          <br />
          de principio a fin.
        </p>
        <p className="text-white/70">
          Calendario, inscripciones, resultados y arbitraje — todo en un solo
          lugar, sin hojas de cálculo ni grupos de WhatsApp perdidos.
        </p>
      </div>
    </div>
  );
}
