"use client";

import { useEffect, useRef, useState } from "react";

import { ballPaths, makeBall, makeIdentityRotation, roll } from "./ball-math";

export type KitRole = "organizador" | "equipo";
export type KitResultSignal = { type: "ok" | "fail"; nonce: number };

const STOPWORDS = /^(de|del|la|las|los|el|y)$/i;

function fit(text: string, max: number, width: number) {
  return Math.max(11, Math.min(max, width / (Math.max(1, text.length) * 0.6)));
}

function initialsFor(text: string) {
  const ini = text
    .trim()
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.test(w))
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 3)
    .toUpperCase();
  return ini || "?";
}

const CONFETTI: [number, number, number, string, number, number][] = [
  [0, 8, 14, "#0b3a22", 0, 1.7],
  [37, 12, 17, "#ffffff", 0.53, 1.95],
  [74, 16, 20, "#09090b", 0.16, 2.2],
  [11, 8, 23, "#0f7a3d", 0.69, 2.45],
  [48, 12, 14, "#0b3a22", 0.32, 2.7],
  [85, 16, 17, "#ffffff", 0.85, 1.7],
  [22, 8, 20, "#09090b", 0.48, 1.95],
  [59, 12, 23, "#0f7a3d", 0.11, 2.2],
  [96, 16, 14, "#0b3a22", 0.64, 2.45],
  [33, 8, 17, "#ffffff", 0.27, 2.7],
  [70, 12, 20, "#09090b", 0.8, 1.7],
  [7, 16, 23, "#0f7a3d", 0.43, 1.95],
  [44, 8, 14, "#0b3a22", 0.06, 2.2],
  [81, 12, 17, "#ffffff", 0.59, 2.45],
  [18, 16, 20, "#09090b", 0.22, 2.7],
  [55, 8, 23, "#0f7a3d", 0.75, 1.7],
  [92, 12, 14, "#0b3a22", 0.38, 1.95],
  [29, 16, 17, "#ffffff", 0.01, 2.2],
  [66, 8, 20, "#09090b", 0.54, 2.45],
  [3, 12, 23, "#0f7a3d", 0.17, 2.7],
  [40, 16, 14, "#0b3a22", 0.7, 1.7],
  [77, 8, 17, "#ffffff", 0.33, 1.95],
  [14, 12, 20, "#09090b", 0.86, 2.2],
  [51, 16, 23, "#0f7a3d", 0.49, 2.45],
  [88, 8, 14, "#0b3a22", 0.12, 2.7],
  [25, 12, 17, "#ffffff", 0.65, 1.7],
  [62, 16, 20, "#09090b", 0.28, 1.95],
  [99, 8, 23, "#0f7a3d", 0.81, 2.2],
  [36, 12, 14, "#0b3a22", 0.44, 2.45],
  [73, 16, 17, "#ffffff", 0.07, 2.7],
  [10, 8, 20, "#09090b", 0.6, 1.7],
  [47, 12, 23, "#0f7a3d", 0.23, 1.95],
  [84, 16, 14, "#0b3a22", 0.76, 2.2],
  [21, 8, 17, "#ffffff", 0.39, 2.45],
];

const STANDS = Array.from({ length: 10 }, (_, i) => -720 + i * 240);

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function sayFor(role: KitRole, primaryText: string, done: boolean): [string, string] {
  if (done) return ["Nos vemos", "en la cancha"];
  if (role === "organizador") {
    return primaryText.trim() ? ["Se ve de", "campeonato"] : ["Estrena", "banderín"];
  }
  return ["Estrena", "camiseta"];
}

function createKitPhysics() {
  return {
    a: 0,
    v: 0,
    l: 0,
    w: 0,
    px: null as number | null,
    time: 0,
    stack: false,
    raf: 0,
    last: 0,
    seen: true,
    timers: [] as ReturnType<typeof setTimeout>[],
  };
}

export function KitScene({
  role,
  primaryText,
  resultSignal,
}: {
  role: KitRole;
  primaryText: string;
  resultSignal?: KitResultSignal;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [done, setDone] = useState(false);

  const [art] = useState(() => ballPaths(makeBall(), roll(makeIdentityRotation(), 34, 22)));

  const physicsRef = useRef<{
    a: number;
    v: number;
    l: number;
    w: number;
    px: number | null;
    time: number;
    stack: boolean;
    raf: number;
    last: number;
    seen: boolean;
    timers: ReturnType<typeof setTimeout>[];
  }>(createKitPhysics());

  useEffect(() => {
    const phys = physicsRef.current!;
    const el = containerRef.current;
    if (!el) return;

    const push = (n: number) => {
      phys.v += (Math.random() < 0.5 ? -1 : 1) * n;
      wake();
    };

    function step(dt: number) {
      if (prefersReducedMotion()) {
        phys.a = 0;
        phys.v = 0;
        phys.l = 0;
        phys.w = 0;
        return;
      }
      phys.time += dt;
      const wind = Math.sin(phys.time * 1.1) * 3 + Math.sin(phys.time * 0.47) * 2;
      phys.v += (-26 * phys.a - 1.7 * phys.v + wind) * dt;
      phys.v = Math.max(-90, Math.min(90, phys.v));
      phys.a += phys.v * dt;
      phys.w += (90 * (phys.a - phys.l) - 8 * phys.w) * dt;
      phys.l += phys.w * dt;
    }

    function frame() {
      const art = el!.querySelector(".kit-art");
      if (!art) return;
      const W = el!.clientWidth || 700;
      const H = el!.clientHeight || 860;
      phys.stack = window.innerWidth <= 900;
      const full = 880;
      const y0 = 206;
      const h0 = 590;
      const h = phys.stack ? h0 : Math.max(full, (720 * H) / W);
      const w = (h * W) / H;
      const shiftX = phys.stack ? -w * 0.235 : 0;
      art.setAttribute(
        "viewBox",
        `${(360 - w / 2 + shiftX).toFixed(1)} ${(phys.stack ? y0 : full - h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`,
      );
    }

    function paint() {
      const sway = el!.querySelector(".sway");
      if (!sway) return;
      frame();
      sway.setAttribute(
        "transform",
        `rotate(${phys.a.toFixed(2)} 360 246) translate(360 246) skewX(${((phys.a - phys.l) * 0.7).toFixed(2)}) translate(-360 -246)`,
      );
    }

    function loop(now: number) {
      phys.raf = 0;
      if (!phys.seen) {
        phys.last = 0;
        return;
      }
      const dt = phys.last ? Math.min(0.05, (now - phys.last) / 1000) : 0.016;
      phys.last = now;
      step(dt);
      paint();
      phys.raf = requestAnimationFrame(loop);
    }

    function wake() {
      if (prefersReducedMotion()) {
        for (let i = 0; i < 240; i++) step(0.016);
        paint();
      } else if (!phys.raf) {
        phys.raf = requestAnimationFrame(loop);
      }
    }

    const move = (e: PointerEvent) => {
      if (phys.px !== null) {
        phys.v += Math.max(-9, Math.min(9, (e.clientX - phys.px) * 0.35));
      }
      phys.px = e.clientX;
      wake();
    };
    const out = () => {
      phys.px = null;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", out);

    let io: IntersectionObserver | undefined;
    if (window.IntersectionObserver) {
      io = new IntersectionObserver((entries) => {
        phys.seen = entries[entries.length - 1]?.isIntersecting ?? true;
        if (phys.seen) wake();
      });
      io.observe(el);
    }
    let ro: ResizeObserver | undefined;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => paint());
      ro.observe(el);
    }

    for (let i = 0; i < 60; i++) step(0.016);
    paint();
    wake();

    (physicsRef.current as unknown as { push: typeof push }).push = push;

    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", out);
      if (phys.raf) cancelAnimationFrame(phys.raf);
      phys.raf = 0;
      phys.timers.forEach(clearTimeout);
      io?.disconnect();
      ro?.disconnect();
    };
     
  }, []);

  const textLenRef = useRef(primaryText.length);
  useEffect(() => {
    const api = physicsRef.current as unknown as { push?: (n: number) => void };
    if (primaryText.length !== textLenRef.current) {
      textLenRef.current = primaryText.length;
      api.push?.(9);
    }
  }, [primaryText]);

  const roleRef = useRef(role);
  useEffect(() => {
    const api = physicsRef.current as unknown as { push?: (n: number) => void };
    if (roleRef.current !== role) {
      roleRef.current = role;
      api.push?.(46);
    }
  }, [role]);

  const pushedNonceRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!resultSignal || resultSignal.nonce === pushedNonceRef.current) return;
    pushedNonceRef.current = resultSignal.nonce;
    const api = physicsRef.current as unknown as { push?: (n: number) => void };
    api.push?.(resultSignal.type === "ok" ? 70 : 120);
     
  }, [resultSignal]);

  const [seenNonce, setSeenNonce] = useState<number | null>(null);
  if (resultSignal && resultSignal.nonce !== seenNonce) {
    setSeenNonce(resultSignal.nonce);
    if (resultSignal.type === "ok") setDone(true);
  }

  useEffect(() => {
    if (!done) return;
    const phys = physicsRef.current;
    const t = setTimeout(() => setDone(false), 4200);
    phys.timers.push(t);
    return () => {
      clearTimeout(t);
      const idx = phys.timers.indexOf(t);
      if (idx >= 0) phys.timers.splice(idx, 1);
    };
     
  }, [done]);

  const isO = role === "organizador";
  const liga = isO ? primaryText.trim().slice(0, 24).toUpperCase() : "";
  const back = !isO ? primaryText.trim().slice(0, 14).toUpperCase() : "";
  const ini = initialsFor(primaryText);
  const [say1, say2] = sayFor(role, primaryText, done);
  const ligaZ = fit(liga || "TU LIGA", 34, 206);
  const nameZ = fit(back || "TU NOMBRE", 27, 134);
  const iniZ = ini.length > 2 ? 92 : 112;

  return (
    <div
      ref={containerRef}
      className={`relative h-[clamp(270px,46vw,420px)] min-h-0 overflow-hidden rounded-2xl ${isO ? "bg-amber" : "bg-amber"} [@media(min-width:901px)]:h-auto [@media(min-width:901px)]:min-h-[640px]`}
    >
      <svg
        className="kit-art pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
        viewBox="0 0 720 880"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <rect x="-900" y="-900" width="2520" height="1800" fill="#ffb224" />
        {STANDS.map((tx) => (
          <g key={tx} transform={`translate(${tx} 0)`}>
            <rect x="6" y="-900" width="228" height="1660" rx="10" fill="#fbaa18" stroke="#e2920a" strokeWidth="5" />
            <path d="M86 292H154M86 312H154M86 332H154" stroke="#e2920a" strokeWidth="8" strokeLinecap="round" />
            <rect x="196" y="500" width="12" height="54" rx="6" fill="#e2920a" />
          </g>
        ))}
        <rect x="-900" y="-900" width="2520" height="1118" fill="#ffb224" />
        <path d="M-900 218H1620" stroke="#e2920a" strokeWidth="8" />
        <rect x="-900" y="760" width="2520" height="400" fill="#e2920a" />
        <rect x="-900" y="744" width="2520" height="34" fill="#2b1800" />
        <path d="M130 778V900M590 778V900M-330 778V900M1050 778V900" stroke="#2b1800" strokeWidth="22" />

        <g transform="translate(566 700) scale(0.56)">
          <circle r="78" fill="#fafafa" />
          <path d={art.seams} stroke="#3f3f46" strokeWidth="4" strokeLinecap="round" />
          <path d={art.pents} fill="#09090b" />
        </g>

        <g fill="#09090b">
          <path d="M96 742V706Q96 696 108 698L128 708Q146 722 172 724Q188 728 186 742Z" />
          <path d="M100 742V750M124 742V750M150 742V750M174 742V750" stroke="#09090b" strokeWidth="8" />
          <path d="M128 712L138 704M142 719L151 711" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
        </g>

        <g className="sway">
          <circle cx="360" cy="246" r="11" fill="#2b1800" />
          {!isO ? (
            <>
              <path
                d="M360 246Q382 262 360 276L282 318M360 276L438 318"
                stroke="#2b1800"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <g transform="translate(151 286) scale(1.39)">
                <path
                  d="M98 20L128 8Q150 40 172 8L202 20L286 74L256 132L222 112V270H78V112L44 132L14 74Z"
                  fill="#0b3a22"
                  stroke="#0b3a22"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <path d="M128 9Q150 26 172 9" stroke="#ffb224" strokeWidth="7" />
                <path d="M28 84L55 124M272 84L245 124" stroke="#ffb224" strokeWidth="7" />
                <path d="M78 258H222" stroke="#ffb224" strokeWidth="7" />
                <text
                  x="150"
                  y="84"
                  textAnchor="middle"
                  fontFamily="'Saira Semi Condensed', 'Saira respaldo', 'Arial Narrow', sans-serif"
                  fontWeight="800"
                  fontSize={nameZ}
                  fill="#ffffff"
                  fillOpacity={back ? 1 : 0.45}
                >
                  {back || "TU NOMBRE"}
                </text>
                <text
                  x="150"
                  y="212"
                  textAnchor="middle"
                  fontFamily="'Saira Semi Condensed', 'Saira respaldo', 'Arial Narrow', sans-serif"
                  fontWeight="800"
                  fontSize="138"
                  letterSpacing="-5"
                  fill="#ffb224"
                  fillOpacity="0.35"
                >
                  10
                </text>
              </g>
            </>
          ) : (
            <>
              <path d="M360 246L214 300M360 246L506 300" stroke="#2b1800" strokeWidth="6" />
              <path d="M208 304H512L360 726Z" fill="#0b3a22" stroke="#0b3a22" strokeWidth="10" strokeLinejoin="round" />
              <path d="M234 322H486L360 672Z" stroke="#ffb224" strokeWidth="5" strokeLinejoin="round" />
              <path d="M196 300H524" stroke="#2b1800" strokeWidth="16" strokeLinecap="round" />
              <text
                x="360"
                y="362"
                textAnchor="middle"
                fontFamily="'Saira Semi Condensed', 'Saira respaldo', 'Arial Narrow', sans-serif"
                fontWeight="800"
                fontSize={ligaZ}
                fill="#ffffff"
                fillOpacity={liga ? 1 : 0.5}
              >
                {liga || "TU LIGA"}
              </text>
              <text
                x="360"
                y="506"
                textAnchor="middle"
                fontFamily="'Saira Semi Condensed', 'Saira respaldo', 'Arial Narrow', sans-serif"
                fontWeight="800"
                fontSize={iniZ}
                letterSpacing="-3"
                fill="#ffb224"
              >
                {ini}
              </text>
              <text x="360" y="394" textAnchor="middle" fontFamily="Urbanist, sans-serif" fontSize="20" fontWeight="700" fill="#ffffff">
                Fundada hoy
              </text>
              <g transform="translate(360 566) scale(0.34)">
                <circle r="78" fill="#fafafa" />
                <path d={art.pents} fill="#0b3a22" />
              </g>
            </>
          )}
        </g>
      </svg>

      {done ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {CONFETTI.map(([left, w, h, bg, delay, dur], i) => (
            <i
              key={i}
              className="auth-confetti"
              style={{
                left: `${left}%`,
                width: w,
                height: h,
                background: bg,
                animationDelay: `${delay}s`,
                animationDuration: `${dur}s`,
              }}
            />
          ))}
          <div
            className="auth-stamp pointer-events-none absolute top-[62%] left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-8deg] rounded-2xl border-8 border-white bg-grass px-6 py-3.5 font-display text-[clamp(38px,5vw,76px)] leading-none font-extrabold text-white uppercase whitespace-nowrap"
          >
            {isO ? "¡Arrancamos!" : "¡Fichado!"}
          </div>
        </div>
      ) : null}

      <div
        aria-live="polite"
        className="pointer-events-none absolute top-3.5 left-3.5 w-fit rounded-xl bg-amber px-3.5 py-2 font-display text-[clamp(34px,6.6vw,56px)] leading-[0.92] font-extrabold tracking-[-0.03em] text-[#2b1800] uppercase [@media(max-width:520px)]:text-[30px] [@media(min-width:901px)]:top-[34px] [@media(min-width:901px)]:right-5 [@media(min-width:901px)]:left-9 [@media(min-width:901px)]:w-auto [@media(min-width:901px)]:rounded-none [@media(min-width:901px)]:bg-transparent [@media(min-width:901px)]:px-0 [@media(min-width:901px)]:py-0 [@media(min-width:901px)]:text-[clamp(48px,5.6vw,82px)]"
      >
        {say1}
        <br />
        {say2}
      </div>
    </div>
  );
}
