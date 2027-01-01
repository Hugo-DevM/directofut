"use client";

import { useEffect, useRef, useState } from "react";

import {
  ballPaths,
  makeBall,
  makeIdentityRotation,
  roll,
  type BallGeometry,
  type Mat3,
} from "./ball-math";

type Focus = "mail" | "pass" | "";
type Mood = "save" | "gol" | "";

export type GoalkeeperResultSignal = { type: "ok" | "fail"; nonce: number };

const SPRING_KEYS = [
  "x",
  "y",
  "rot",
  "lx",
  "ly",
  "la",
  "rx",
  "ry",
  "ra",
  "px",
  "py",
  "smile",
  "open",
  "brow",
  "tilt",
] as const;
type SpringKey = (typeof SPRING_KEYS)[number];
type Pose = Record<SpringKey, number>;
type Spring = { p: number; v: number };

type Ball = {
  t: number;
  x: number;
  y: number;
  r: number;
  from: [number, number, number];
  to: [number, number, number];
  arc: number;
  T: number;
};

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function computePose(
  t: number,
  calm: number,
  stack: boolean,
  mouse: [number, number] | null,
  focus: Focus,
  mailLength: number,
  show: boolean,
  mood: Mood,
  ballT: number,
): Pose {
  const q: Pose = {
    x: Math.sin(t * 1.5) * 26 * calm,
    y: 0,
    rot: 0,
    lx: -112,
    ly: -214 + Math.sin(t * 3) * 6 * calm,
    la: -24,
    rx: 112,
    ry: -214 - Math.sin(t * 3) * 6 * calm,
    ra: 24,
    px: 0,
    py: 0,
    smile: 0.35,
    open: 0,
    brow: 0,
    tilt: 0,
  };

  if (mouse) {
    q.px = mouse[0];
    q.py = mouse[1];
    q.x = mouse[0] * 44;
  }

  if (focus === "mail") {
    const k = Math.min(1, mailLength / 24);
    q.px = stack ? k * 2 - 1 : 0.35 + k * 0.65;
    q.py = stack ? 1 : 0.15 + 0.2 * k;
    q.x = stack ? 0 : 20;
    q.tilt = stack ? (k - 0.5) * 10 : 4 + k * 5;
    q.brow = 0.5;
    q.lx = -92;
    q.ly = -196;
    q.rx = 92;
    q.ry = -196;
  }

  if (focus === "pass") {
    q.x = 0;
    q.lx = -21;
    q.ly = -322;
    q.la = 6;
    q.rx = 21;
    q.ry = -322;
    q.ra = -6;
    q.smile = 0;
    q.brow = 0.3;
    if (show) {
      q.rx = 62;
      q.ry = -300;
      q.ra = 26;
      q.px = stack ? 0.2 : 0.9;
      q.py = stack ? 1 : 0.3;
      q.smile = 0.8;
      q.brow = 1;
      q.tilt = 5;
    }
  }

  if (mood === "save") {
    q.x = 0;
    q.y = ballT >= 1 ? 0 : -14;
    q.lx = -44;
    q.ly = -212;
    q.la = 30;
    q.rx = 44;
    q.ry = -212;
    q.ra = -30;
    q.smile = 1;
    q.brow = 0.8;
    q.px = stack ? 0 : 0.7;
    q.py = 0.2;
    q.tilt = -4;
  }

  if (mood === "gol") {
    q.x = -62;
    q.y = -46;
    q.rot = -58;
    q.lx = -26;
    q.ly = -372;
    q.la = -6;
    q.rx = 28;
    q.ry = -372;
    q.ra = 6;
    q.px = 1;
    q.py = 0.6;
    q.smile = -0.5;
    q.open = 1;
    q.brow = 1.4;
  }

  return q;
}

function sayFor(focus: Focus, show: boolean, mood: Mood): [string, string] {
  if (mood === "gol") return ["¡Gol!", "Adentro"];
  if (mood === "save") return ["¡Atajada!", "Otra vez"];
  if (focus === "pass") return show ? ["Bueno,", "un ojito"] : ["No estoy", "viendo"];
  if (focus === "mail") return ["Ya te vi", "llegar"];
  return ["Te toca", "tirar"];
}

function createGoalkeeperPhysics() {
  const springs = {} as Record<SpringKey, Spring>;
  for (const k of SPRING_KEYS) springs[k] = { p: 0, v: 0 };
  return {
    springs,
    ball: { t: 1, x: 360, y: 760, r: 46, from: [360, 760, 46], to: [360, 760, 46], arc: 0, T: 0.5 } as Ball,
    geometry: makeBall(),
    rot: roll(makeIdentityRotation(), 34, 22),
    time: 0,
    mouse: null as [number, number] | null,
    stack: false,
    net: 0,
    raf: 0,
    last: 0,
    seen: true,
    timers: [] as ReturnType<typeof setTimeout>[],
  };
}

export function GoalkeeperScene({
  focus,
  mailLength,
  show,
  resultSignal,
}: {
  focus: Focus;
  mailLength: number;
  show: boolean;
  resultSignal?: GoalkeeperResultSignal;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mood, setMood] = useState<Mood>("");

  const liveRef = useRef({ focus, mailLength, show, mood });
  useEffect(() => {
    liveRef.current = { focus, mailLength, show, mood };
  });

  const physicsRef = useRef<{
    springs: Record<SpringKey, Spring>;
    ball: Ball;
    geometry: BallGeometry;
    rot: Mat3;
    time: number;
    mouse: [number, number] | null;
    stack: boolean;
    net: number;
    raf: number;
    last: number;
    seen: boolean;
    timers: ReturnType<typeof setTimeout>[];
  }>(createGoalkeeperPhysics());

  useEffect(() => {
    const phys = physicsRef.current!;
    const el = containerRef.current;
    if (!el) return;

    const kick = (to: [number, number, number], T: number, arc: number) => {
      const b = phys.ball;
      b.from = [b.x, b.y, b.r];
      b.to = to;
      b.t = 0;
      b.T = T;
      b.arc = arc;
    };

    const step = (dt: number) => {
      phys.time += dt;
      const { focus: f, mailLength: ml, show: s, mood: m } = liveRef.current;
      const calm = prefersReducedMotion() ? 0 : 1;
      const pose = computePose(phys.time, calm, phys.stack, phys.mouse, f, ml, s, m, phys.ball.t);
      const fast = m ? 15 : 11;
      for (const k of SPRING_KEYS) {
        const o = phys.springs[k];
        for (let i = 0; i < 3; i++) {
          const h = dt / 3;
          o.v += (fast * fast * (pose[k] - o.p) - 1.7 * fast * o.v) * h;
          o.p += o.v * h;
        }
      }

      const b = phys.ball;
      if (b.t < 1) {
        const was = b.t;
        const ox = b.x;
        const oy = b.y;
        b.t = Math.min(1, b.t + dt / b.T);
        const t = b.t;
        b.x = b.from[0] + (b.to[0] - b.from[0]) * t;
        b.y = b.from[1] + (b.to[1] - b.from[1]) * t - Math.sin(Math.PI * t) * b.arc;
        b.r = b.from[2] + (b.to[2] - b.from[2]) * t;
        phys.rot = roll(phys.rot, (b.x - ox) * 1.4, (b.y - oy) * 1.4);
        if (t >= 1 && was < 1 && m === "gol") phys.net = 1;
      } else if (m === "gol") {
        b.y = Math.min(622, b.y + dt * 330 * Math.max(0, 1 - phys.net * 1.1));
        phys.rot = roll(phys.rot, 0, 2);
      }
      phys.net *= Math.exp(-dt * 2.4);
    };

    const paint = () => {
      const art = el.querySelector(".art");
      if (!art) return;
      frame();

      const $ = (c: string) => el.querySelector(c);
      const set = (c: string, a: string, v: string) => $(c)?.setAttribute(a, v);
      const k: Record<SpringKey, number> = {} as Record<SpringKey, number>;
      for (const key of SPRING_KEYS) k[key] = phys.springs[key].p;

      let d = "";
      const w = phys.net * (0.7 + 0.5 * Math.cos(phys.time * 20));
      const P = (x: number, y: number) => {
        const u = x - 585;
        const v = y - 322;
        const r = Math.hypot(u, v);
        const f = r < 230 ? (1 - r / 230) ** 2 : 0;
        return `${(x + u * f * w * 1.2 + 16 * f * w).toFixed(1)} ${(y + v * f * w * 1.2 - 14 * f * w).toFixed(1)}`;
      };
      for (let y = 270; y < 646; y += 30) {
        d += "M";
        for (let x = 60; x <= 660; x += 30) d += (x > 60 ? "L" : "") + P(x, y);
      }
      for (let x = 90; x < 660; x += 30) {
        d += "M";
        for (let y = 240; y <= 645; y += 27) d += (y > 240 ? "L" : "") + P(x, y);
      }
      set(".net", "d", d);

      set(".gk", "transform", `translate(${(360 + k.x).toFixed(1)} ${(648 + k.y).toFixed(1)}) rotate(${k.rot.toFixed(1)} 0 -150)`);
      set(".shade", "cx", (360 + k.x * 1.2).toFixed(1));
      set(".shade", "rx", (92 + Math.abs(k.rot) * 0.9).toFixed(1));

      const f = -k.x * 0.55;
      const stretch = Math.abs(k.rot) / 58;
      const fL: [number, number] = [-40 + f * (1 - stretch) - 22 * stretch, -8];
      const fR: [number, number] = [40 + f * (1 - stretch) + 10 * stretch, -8 - 26 * stretch];
      const kn = (a: [number, number], s: number): [number, number] => [(s * 26 + a[0]) / 2 + s * 9, -66];
      const kl = kn(fL, -1);
      const kr = kn(fR, 1);
      const p = (a: [number, number]) => `${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
      set(".legs", "d", `M-27 -108L${p(kl)}M27 -108L${p(kr)}`);
      set(".socks", "d", `M${p(kl)}L${p([fL[0], fL[1] - 10])}M${p(kr)}L${p([fR[0], fR[1] - 10])}`);
      set(".boots", "d", `M${p(fL)}l-15 3M${p(fR)}l15 3`);

      const arm = (s: number, hx: number, hy: number) => {
        const sx = s * 52;
        const sy = -254;
        let dx = hx - sx;
        let dy = hy - sy;
        const D = Math.hypot(dx, dy) || 1;
        const m = Math.min(D, 126);
        dx *= m / D;
        dy *= m / D;
        const c = Math.sqrt(Math.max(0, 64 * 64 - (m * m) / 4));
        const n: [number, number] = [(-dy / m) * s, (dx / m) * s];
        const up = n[1] < 0 && n[0] * s < 0.2 ? -1 : 1;
        return {
          s: [sx, sy] as [number, number],
          e: [sx + dx / 2 + n[0] * c * up, sy + dy / 2 + n[1] * c * up] as [number, number],
          h: [sx + dx, sy + dy] as [number, number],
        };
      };
      const A = arm(-1, k.lx, k.ly);
      const B = arm(1, k.rx, k.ry);
      const mid = (a: [number, number], b: [number, number], t: number): [number, number] => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
      ];
      set(".armsB", "d", [A, B].map((a) => `M${p(a.s)}L${p(a.e)}L${p(a.h)}`).join(""));
      set(".armsA", "d", [A, B].map((a) => `M${p(a.s)}L${p(mid(a.s, a.e, 0.8))}`).join(""));
      set(".gL", "transform", `translate(${p(A.h)}) rotate(${k.la.toFixed(1)})`);
      set(".gR", "transform", `translate(${p(B.h)}) rotate(${k.ra.toFixed(1)}) scale(-1 1)`);
      set(".head", "transform", `rotate(${k.tilt.toFixed(1)} 0 -284)`);

      const blink = prefersReducedMotion() ? 1 : phys.time % 3.7 > 3.58 ? 0.1 : 1;
      set(".eyes", "transform", `translate(0 ${(-334 * (1 - blink)).toFixed(1)}) scale(1 ${blink})`);
      el.querySelectorAll(".pu").forEach((o, i) => {
        o.setAttribute("cx", ((i ? 17 : -17) + Math.max(-1, Math.min(1, k.px)) * 5).toFixed(1));
        o.setAttribute("cy", (-334 + Math.max(-1, Math.min(1, k.py)) * 5.5).toFixed(1));
      });
      const br = -353 - k.brow * 6;
      set(".brow", "d", `M-28 ${(br + 3).toFixed(1)}Q-17 ${(br - 4).toFixed(1)} -7 ${br.toFixed(1)}M28 ${(br + 3).toFixed(1)}Q17 ${(br - 4).toFixed(1)} 7 ${br.toFixed(1)}`);
      const sm = k.smile * 9;
      const o = Math.max(0, k.open) * 13;
      set(
        ".mouth",
        "d",
        `M-13 ${(-303 - sm * 0.3).toFixed(1)}Q0 ${(-303 + sm - o * 0.6).toFixed(1)} 13 ${(-303 - sm * 0.3).toFixed(1)}Q0 ${(-303 + sm + o).toFixed(1)} -13 ${(-303 - sm * 0.3).toFixed(1)}Z`,
      );

      const b = phys.ball;
      const z = ballPaths(phys.geometry, phys.rot);
      set(".ball", "transform", `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) scale(${(b.r / 78).toFixed(3)})`);
      set(".seam", "d", z.seams);
      set(".pent", "d", z.pents);
      const far = (46 - b.r) / 18;
      set(".bshade", "cx", b.x.toFixed(1));
      set(".bshade", "cy", (804 - far * 150).toFixed(1));
      set(".bshade", "rx", (46 - far * 20).toFixed(1));
    };

    const loop = (now: number) => {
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
    };

    const wake = () => {
      if (prefersReducedMotion()) {
        for (let i = 0; i < 240; i++) step(0.016);
        paint();
      } else if (!phys.raf) {
        phys.raf = requestAnimationFrame(loop);
      }
    };

    function frame() {
      const node = el as HTMLDivElement;
      const art = node.querySelector(".art");
      if (!art) return;
      const W = node.clientWidth || 700;
      const H = node.clientHeight || 860;
      phys.stack = window.innerWidth <= 900;
      const full = 880;
      const y0 = 218;
      const h0 = 600;
      const h = phys.stack ? h0 : Math.max(full, (720 * H) / W);
      const w = (h * W) / H;
      const shiftX = phys.stack ? -w * 0.235 : 0;
      art.setAttribute(
        "viewBox",
        `${(360 - w / 2 + shiftX).toFixed(1)} ${(phys.stack ? y0 : full - h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`,
      );
    }

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      phys.mouse = [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1];
      wake();
    };
    const out = () => {
      phys.mouse = null;
      wake();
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

    (physicsRef.current as unknown as { wake: typeof wake; kick: typeof kick }).wake = wake;
    (physicsRef.current as unknown as { wake: typeof wake; kick: typeof kick }).kick = kick;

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

  const [moodNonce, setMoodNonce] = useState(0);
  const [seenNonce, setSeenNonce] = useState<number | null>(null);
  if (resultSignal && resultSignal.nonce !== seenNonce) {
    setSeenNonce(resultSignal.nonce);
    setMood(resultSignal.type === "ok" ? "gol" : "save");
    setMoodNonce((n) => n + 1);
  }

  function triggerGoal() {
    setMood("gol");
    setMoodNonce((n) => n + 1);
  }

  useEffect(() => {
    if (!mood) return;
    const phys = physicsRef.current;
    const api = physicsRef.current as unknown as {
      wake?: () => void;
      kick?: (to: [number, number, number], T: number, arc: number) => void;
    };
    const ok = mood === "gol";
    api.kick?.(ok ? [585, 322, 28] : [360, 440, 34], 0.5, ok ? 70 : 40);
    api.wake?.();
    const t = setTimeout(
      () => {
        setMood("");
        api.kick?.([360, 760, 46], 0.6, 60);
        api.wake?.();
      },
      ok ? 3600 : 2100,
    );
    phys.timers.push(t);
    return () => {
      clearTimeout(t);
      const idx = phys.timers.indexOf(t);
      if (idx >= 0) phys.timers.splice(idx, 1);
    };

  }, [mood, moodNonce]);

  const [say1, say2] = sayFor(focus, show, mood);

  return (
    <div
      ref={containerRef}
      className="relative h-[clamp(270px,46vw,420px)] min-h-0 overflow-hidden rounded-2xl bg-forest [@media(min-width:901px)]:h-auto [@media(min-width:901px)]:min-h-[640px]"
    >
      <svg
        className="art pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
        viewBox="0 0 720 880"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <radialGradient id="gk-lz">
            <stop offset="0" stopColor="#ffeebe" stopOpacity="0.5" />
            <stop offset="0.35" stopColor="#ffeebe" stopOpacity="0.13" />
            <stop offset="1" stopColor="#ffeebe" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-900" y="-900" width="2520" height="1540" fill="#0b3a22" />
        <g transform="translate(618 60)">
          <circle r="150" fill="url(#gk-lz)" />
          <rect x="-46" y="-12" width="26" height="22" rx="4" fill="#fff6dc" />
          <rect x="-13" y="-12" width="26" height="22" rx="4" fill="#fff6dc" />
          <rect x="20" y="-12" width="26" height="22" rx="4" fill="#fff6dc" />
        </g>
        <g transform="translate(1140 60)">
          <circle r="150" fill="url(#gk-lz)" />
          <rect x="-46" y="-12" width="26" height="22" rx="4" fill="#fff6dc" />
          <rect x="-13" y="-12" width="26" height="22" rx="4" fill="#fff6dc" />
          <rect x="20" y="-12" width="26" height="22" rx="4" fill="#fff6dc" />
        </g>
        {Array.from({ length: 42 }).map((_, i) => {
          const x = -560 + i * 50;
          const palette = ["#1d5a38", "#7f5a1c", "#2c6b49", "#17482d"];
          return (
            <g key={i}>
              <circle cx={x} cy={186 + ((i * 37) % 17)} r="13" fill={palette[i % 4]} />
              <circle cx={x} cy={220 + ((i * 37) % 17)} r="13" fill={palette[(i + 3) % 4]} />
            </g>
          );
        })}
        <rect x="-900" y="228" width="2520" height="420" fill="#0a3220" />
        <rect x="-900" y="640" width="2520" height="700" fill="#12703b" />
        <path
          d="M-900 640H-300L-620 1340H-900ZM40 640H300L240 1340H-240ZM560 640H820L1140 1340H660ZM1100 640H1620V1340H1700Z"
          fill="#0f6334"
        />
        <path d="M-900 644H1620" stroke="#e3f3e9" strokeWidth="6" />
        <path d="M-60 644L-150 716H870L780 644" stroke="#e3f3e9" strokeWidth="6" />
        <ellipse cx="360" cy="800" rx="20" ry="7" fill="#e3f3e9" />
        <clipPath id="gk-arco">
          <path d="M60 240H660V646H60Z" />
        </clipPath>
        <path className="net" clipPath="url(#gk-arco)" stroke="#9cc5ac" strokeOpacity="0.55" strokeWidth="2" />
        <path d="M60 646V240H660V646" stroke="#ffffff" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse className="shade" cx="360" cy="652" rx="92" ry="13" fill="#04140b" fillOpacity="0.45" />
        <g className="gk" strokeLinecap="round" strokeLinejoin="round">
          <path className="legs" stroke="#a9683f" strokeWidth="30" />
          <path className="socks" stroke="#ffb224" strokeWidth="30" />
          <path className="boots" stroke="#ffffff" strokeWidth="24" />
          <path d="M-50 -176H50L56 -104H8L0 -124L-8 -104H-56Z" fill="#09090b" stroke="#09090b" strokeWidth="10" />
          <path className="armsB" stroke="#a9683f" strokeWidth="25" />
          <path className="armsA" stroke="#ffb224" strokeWidth="34" />
          <path
            d="M-24 -286L-60 -266L-50 -166H50L60 -266L24 -286Q0 -270 -24 -286Z"
            fill="#ffb224"
            stroke="#ffb224"
            strokeWidth="8"
          />
          <path d="M-49 -190H49M-53 -205H53" stroke="#2b1800" strokeWidth="6" strokeLinecap="butt" />
          <text
            x="0"
            y="-216"
            textAnchor="middle"
            fontFamily="'Saira Semi Condensed', 'Saira respaldo', 'Arial Narrow', sans-serif"
            fontWeight="800"
            fontSize="46"
            fill="#2b1800"
            stroke="none"
          >
            1
          </text>
          <path d="M0 -292V-276" stroke="#a9683f" strokeWidth="28" />
          <g className="head">
            <path d="M-45 -330V-326M45 -330V-326" stroke="#a9683f" strokeWidth="18" />
            <path
              d="M-42 -350Q-44 -286 0 -282Q44 -286 42 -350Q38 -384 0 -384Q-38 -384 -42 -350Z"
              fill="#c17c4e"
            />
            <path
              d="M-46 -340Q-52 -402 2 -404Q54 -402 46 -340Q42 -366 24 -368Q-10 -362 -28 -372Q-42 -362 -46 -340Z"
              fill="#1a1210"
            />
            <g className="eyes">
              <ellipse cx="-17" cy="-334" rx="11" ry="12" fill="#ffffff" />
              <ellipse cx="17" cy="-334" rx="11" ry="12" fill="#ffffff" />
              <circle className="pu" cx="-17" cy="-334" r="6" fill="#09090b" />
              <circle className="pu" cx="17" cy="-334" r="6" fill="#09090b" />
            </g>
            <path className="brow" stroke="#1a1210" strokeWidth="6" />
            <path d="M0 -326Q5 -318 -1 -316" stroke="#8d5232" strokeWidth="4" />
            <path className="mouth" stroke="#4a1f12" strokeWidth="5" fill="#4a1f12" />
          </g>
          <g className="gL">
            <circle r="24" fill="#ffffff" />
            <path
              d="M-15 -8V-34M-5 -10V-41M6 -10V-41M16 -8V-33M-21 4L-31 -10"
              stroke="#ffffff"
              strokeWidth="12"
            />
            <rect x="-22" y="-14" width="44" height="36" rx="14" fill="#ffffff" />
            <rect x="-18" y="18" width="36" height="15" rx="6" fill="#09090b" />
            <path d="M-10 0H10" stroke="#ffb224" strokeWidth="7" />
          </g>
          <g className="gR">
            <circle r="24" fill="#ffffff" />
            <path
              d="M-15 -8V-34M-5 -10V-41M6 -10V-41M16 -8V-33M-21 4L-31 -10"
              stroke="#ffffff"
              strokeWidth="12"
            />
            <rect x="-22" y="-14" width="44" height="36" rx="14" fill="#ffffff" />
            <rect x="-18" y="18" width="36" height="15" rx="6" fill="#09090b" />
            <path d="M-10 0H10" stroke="#ffb224" strokeWidth="7" />
          </g>
        </g>
        <ellipse className="bshade" cx="360" cy="800" rx="46" ry="10" fill="#04140b" fillOpacity="0.45" />
        <g className="ball">
          <circle r="78" fill="#fafafa" />
          <path className="seam" stroke="#3f3f46" strokeWidth="4" strokeLinecap="round" />
          <path className="pent" fill="#09090b" stroke="#09090b" strokeWidth="3" strokeLinejoin="round" />
        </g>
      </svg>
      <div
        aria-live="polite"
        className="pointer-events-none absolute top-[18px] right-5 left-5 font-display text-[clamp(34px,6.6vw,56px)] leading-[0.92] font-extrabold tracking-[-0.03em] text-white uppercase [@media(min-width:901px)]:top-[34px] [@media(min-width:901px)]:left-9 [@media(min-width:901px)]:text-[clamp(48px,5.6vw,82px)]"
      >
        {say1}
        <br />
        {say2}
      </div>
      <button
        type="button"
        onClick={triggerGoal}
        className="absolute right-4 bottom-4 rounded-full border-2 border-white/40 bg-black/25 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/15"
      >
        Patear
      </button>
    </div>
  );
}
