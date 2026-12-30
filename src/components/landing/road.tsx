"use client";

import { useEffect, useRef, useState } from "react";
import { SectionKicker } from "./section-kicker";

const ROAD = [
  {
    title: "Registro",
    desc: "Abres tu liga y compartes el enlace con los capitanes.",
  },
  {
    title: "Rol",
    desc: "Quedan listas las jornadas, las canchas y los horarios.",
  },
  {
    title: "Jornada",
    desc: "Se juega, se captura el marcador y la tabla se mueve.",
  },
  {
    title: "Campeón",
    desc: "La tabla decide. Nadie discute cuántos puntos llevaba.",
  },
];

type Lap = { p: number; v: number; to: number; raf: number; last: number; begun: boolean };

function stillPrefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Un solo avance continuo `p` de 0 a 4; cada paso descansa en i + 0.5, la
 * mitad de su semicírculo. El resorte amortiguado (lapStep) y la pintura
 * (lapPaint) escriben directo en el DOM vía refs — no en estado de React —
 * para que no haya saltos al cambiar de paso a medio recorrido.
 */
export function Road() {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lapRef = useRef<Lap>({ p: 0.5, v: 0, to: 0.5, raf: 0, last: 0, begun: false });

  const lapPaint = () => {
    const root = rootRef.current;
    if (!root) return;
    const { p, v } = lapRef.current;
    root.querySelectorAll<SVGSVGElement>(".lap").forEach((el, i) => {
      const t = Math.max(0, Math.min(1, p - i));
      const here = p >= i && (p < i + 1 || i === 3);
      const a = Math.PI * (1 - t);
      el.style.zIndex = here ? "2" : "1";

      const trail = el.querySelector<SVGPathElement>(".trail");
      if (trail) {
        trail.style.strokeDashoffset = String(1 - t);
        trail.style.opacity = t > 0 ? "1" : "0";
      }

      const node = el.querySelector<SVGCircleElement>(".node");
      const lit = p >= i;
      if (node) {
        node.style.fill = lit ? "#ffb224" : "#09090b";
        node.style.stroke = lit ? "#ffb224" : "#71717a";
      }

      const roll = el.querySelector<SVGGElement>(".roll");
      if (roll) {
        roll.style.display = here ? "" : "none";
        if (here) {
          roll.setAttribute(
            "transform",
            `translate(${(160 + 160 * Math.cos(a)).toFixed(2)} ${(180 - 160 * Math.sin(a)).toFixed(2)}) rotate(${((p - 0.5) * 720).toFixed(1)})`
          );
          const halo = roll.querySelector<SVGCircleElement>(".halo");
          if (halo) halo.style.opacity = String(Math.max(0, 0.6 - Math.abs(v) * 2.5));
        }
      }
    });
  };

  const lapStep = (now: number) => {
    const l = lapRef.current;
    l.raf = 0;
    let dt = l.last ? Math.min(0.05, (now - l.last) / 1000) : 0.016;
    l.last = now;
    for (; dt > 0; dt -= 0.004) {
      const h = Math.min(0.004, dt);
      const w = 3.6;
      l.v += (w * w * (l.to - l.p) - 2 * w * l.v) * h;
      l.p += l.v * h;
    }
    if (Math.abs(l.to - l.p) < 0.0006 && Math.abs(l.v) < 0.002) {
      l.p = l.to;
      l.v = 0;
      l.last = 0;
    } else {
      l.raf = requestAnimationFrame(lapStep);
    }
    lapPaint();
  };

  const travel = (i: number) => {
    const l = lapRef.current;
    l.to = i + 0.5;
    l.begun = true;
    setActive((prev) => (prev === i ? prev : i));
    if (stillPrefersReducedMotion()) {
      l.p = l.to;
      l.v = 0;
      lapPaint();
    } else if (!l.raf) {
      l.raf = requestAnimationFrame(lapStep);
    }
  };

  useEffect(() => {
    lapPaint();
    const root = rootRef.current;
    const lap = lapRef.current;
    if (!root || !window.IntersectionObserver) return;
    const io = new IntersectionObserver(
      (entries) => {
        const on = entries[entries.length - 1].isIntersecting;
        if (on && !lap.begun) {
          lap.p = 0;
          lapPaint();
          travel(0);
        }
      },
      { threshold: 0.45 }
    );
    io.observe(root);
    return () => {
      cancelAnimationFrame(lap.raf);
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      ref={rootRef}
      className="bg-zinc-950 px-4 pt-10 pb-26 text-zinc-50 sm:px-8 md:px-16"
    >
      <SectionKicker n={6} label="El camino" tone="dark" />
      <h2 className="font-display my-[72px] text-right text-[clamp(38px,5.2vw,76px)] leading-[0.94] font-extrabold tracking-[-0.025em] uppercase">
        De cero
        <br />a campeón
      </h2>
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] sm:gap-y-0">
        {ROAD.map((p, i) => (
          <button
            key={p.title}
            type="button"
            onClick={() => travel(i)}
            onMouseEnter={() => travel(i)}
            className="flex flex-col items-start border-0 bg-transparent p-0 text-left text-zinc-50"
          >
            <svg
              aria-hidden
              viewBox="0 0 320 196"
              className="lap relative block w-full overflow-visible"
              fill="none"
            >
              <path
                d="M0 180A160 160 0 0 1 320 180"
                stroke="#71717a"
                strokeWidth={2.5}
                strokeDasharray="5 9"
                strokeLinecap="round"
              />
              <path
                className="trail"
                d="M0 180A160 160 0 0 1 320 180"
                pathLength={1}
                stroke="#ffb224"
                strokeWidth={4}
                strokeDasharray="1 2"
                style={{ strokeDashoffset: 1, opacity: 0 }}
              />
              <circle
                className="node"
                cx={0}
                cy={180}
                r={8}
                fill="#09090b"
                stroke="#71717a"
                strokeWidth={3}
              />
              <g className="roll" transform="translate(160 20)" style={{ display: "none" }}>
                <circle className="halo" r={27} fill="none" stroke="#ffb224" strokeWidth={2.5} />
                <image href="/soccer-ball.png" x={-16} y={-16} width={32} height={32} />
              </g>
            </svg>
            <span
              className="font-display mt-3.5 text-[24px] leading-[1.1] font-extrabold uppercase transition-colors duration-500 sm:mt-5.5 sm:text-[36px]"
              style={{ color: i === active ? "#ffb224" : "#fafafa" }}
            >
              {p.title}
            </span>
            <span className="py-2 pr-2 text-base leading-[1.4] text-zinc-300 sm:pr-7 sm:text-lg sm:leading-[1.45]">
              {p.desc}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
