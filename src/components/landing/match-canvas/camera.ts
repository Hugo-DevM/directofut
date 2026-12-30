import type { MatchEngine } from "./engine";
import type { Player, Project } from "./types";

const BOARD_TEXT = ["DIRECTOFUT", "PUERTO VALLARTA", "DIRECTOFUT", "BAHÍA DE BANDERAS"];

function drawBall(g: CanvasRenderingContext2D, pr: Project, engine: MatchEngine) {
  const b = engine.ball;
  const p = pr(b.x, b.y, b.z + 0.24);
  const q = (0.27 * p[2]) / 78;
  const s = engine.ballGeometry.paths();
  g.save();
  g.translate(p[0], p[1]);
  g.scale(q, q);
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(0, 0, 78, 0, 7);
  g.fill();
  g.strokeStyle = "#3f3f46";
  g.lineWidth = 5;
  g.stroke(new Path2D(s.seams));
  g.fillStyle = "#09090b";
  g.fill(new Path2D(s.pents));
  g.restore();
}

/** Un jugador: huesos con ciclo de carrera, patada, festejo y lance del portero. */
function drawMan(g: CanvasRenderingContext2D, m: Player, pr: Project, engine: MatchEngine) {
  const o = pr(m.x, m.y, 0);
  const k = o[2] * 1.18;
  const run = Math.min(1, (m.sp ?? 0) / 4.5);
  const joy = !!(m.joy && engine.goal && engine.goal.done);
  const turn = (m.sp ?? 0) > 0.4 ? Math.max(0.35, Math.abs(m.vx) / (m.sp ?? 1)) : 0.5;
  const f = m.face * turn;
  const shirt = m.gk ? (m.team ? "#e4572e" : "#3b82f6") : m.team ? "#fafafa" : "#ffb224";
  const short = m.gk ? "#09090b" : m.team ? "#09090b" : "#0b3a22";
  const sock = m.gk ? "#09090b" : m.team ? "#fafafa" : "#ffb224";

  const leg = (ph: number, kick: number): [number, number, number, number, number] => {
    let a = Math.sin(ph) * (0.18 + 0.62 * run) * Math.min(1, (m.sp ?? 0) * 1.5);
    let b = (0.12 + Math.max(0, Math.sin(ph + 2.2)) * 1.45 * run) * Math.min(1, (m.sp ?? 0) * 1.5) + 0.06;
    if (kick > 0) {
      const t = 1 - kick;
      a = t < 0.3 ? (-0.75 * t) / 0.3 : -0.75 + 2 * Math.min(1, (t - 0.3) / 0.22) - Math.max(0, t - 0.55) * 2.4;
      b = t < 0.3 ? (1.3 * t) / 0.3 : Math.max(0.08, 1.3 - (t - 0.3) * 6);
    }
    const kx = Math.sin(a) * 0.46 * f;
    const ky = -Math.cos(a) * 0.46;
    return [kx, ky, kx + Math.sin(a - b) * 0.47 * f, ky - Math.cos(a - b) * 0.47, a - b];
  };

  const A = leg(m.ph, m.kick);
  const B = leg(m.ph + Math.PI, 0);
  let hip = -Math.min(A[3], B[3]) + 0.06;
  if (joy) hip += Math.abs(Math.sin(engine.time * 7 + m.i)) * 0.35;

  g.save();
  g.translate(o[0], o[1]);
  g.scale(k, k);
  if (m.dive) {
    const t = m.dive;
    g.translate(0, -0.9 * Math.sin(t * 2.6));
    g.rotate(-0.5 * m.face * t);
    g.translate((m.side ?? 0) * 0.1, 0);
  }
  const Y = (v: number) => -(hip + v);
  const lean = 0.1 * f + 0.2 * run * f;
  const nx = lean;
  const sh = 0.56;

  const st = (pts: [number, number][], w: number, c: string) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], Y(p[1])) : g.moveTo(p[0], Y(p[1]))));
    g.stroke();
  };

  const limb = (q: [number, number, number, number, number], side: number, dark: boolean) => {
    const x = side * 0.07;
    st([[x, 0], [x + q[0], q[1]]], 0.17, m.skin);
    st([[x + q[0], q[1]], [x + q[2], q[3]]], 0.135, sock);
    st(
      [
        [x + q[2], q[3]],
        [x + q[2] + (0.17 * f) / turn * Math.max(0.5, turn), q[3] + 0.02 + Math.min(0, q[4]) * 0.08],
      ],
      0.12,
      m.team ? "#ffb224" : "#ffffff"
    );
    st([[x, 0.02], [x + q[0] * 0.62, q[1] * 0.62]], 0.24, short);
    if (dark) st([[x, 0], [x + q[0], q[1]], [x + q[2], q[3]]], 0.2, "rgba(4,20,12,0.28)");
  };

  const arm = (ph: number, side: number, dark: boolean) => {
    const a = Math.sin(ph) * (0.2 + 0.75 * run);
    const e = 0.5 + 0.9 * run;
    const x = nx + side * 0.2 * (1.2 - turn * 0.6);
    const y = sh - 0.04;
    let ex = x + Math.sin(a) * 0.29 * f + side * 0.06;
    let ey = y - Math.cos(a) * 0.29;
    let hx = ex + Math.sin(a + e) * 0.27 * f;
    let hy = ey - Math.cos(a + e) * 0.27;
    if (joy || m.dive) {
      const w = joy ? Math.sin(engine.time * 9 + m.i + side) * 0.08 : 0;
      ex = x + side * 0.16;
      ey = y + 0.22;
      hx = ex + side * 0.05 + w;
      hy = ey + 0.3;
    }
    st([[x, y], [ex, ey]], 0.14, m.skin);
    st([[ex, ey], [hx, hy]], 0.115, m.skin);
    st([[x, y], [x + (ex - x) * 0.6, y + (ey - y) * 0.6]], 0.19, shirt);
    if (dark) st([[x, y], [ex, ey], [hx, hy]], 0.15, "rgba(4,20,12,0.28)");
  };

  arm(m.ph, -m.face, true);
  limb(B, -1, true);
  limb(A, 1, false);

  g.fillStyle = shirt;
  const w0 = 0.15 + 0.05 * (1 - turn);
  const w1 = 0.2 + 0.07 * (1 - turn);
  g.beginPath();
  g.moveTo(-w0, Y(-0.06));
  g.lineTo(nx - w1, Y(sh - 0.02));
  g.quadraticCurveTo(nx, Y(sh + 0.1), nx + w1, Y(sh - 0.02));
  g.lineTo(w0, Y(-0.06));
  g.closePath();
  g.fill();

  g.fillStyle = "rgba(4,20,12,0.16)";
  g.beginPath();
  g.moveTo(-w0 * m.face, Y(-0.06));
  g.lineTo(nx - w1 * m.face, Y(sh - 0.02));
  g.lineTo(nx, Y(sh));
  g.lineTo(0, Y(-0.06));
  g.fill();

  g.save();
  g.translate(nx * 0.6, Y(0.2));
  g.scale(0.01, 0.01);
  g.fillStyle = m.team || m.gk ? "#09090b" : "#2b1800";
  g.font = "800 29px 'Saira Semi Condensed', Urbanist, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillText(String(m.n), 0, 0);
  g.restore();

  arm(m.ph + Math.PI, m.face, false);

  const hx = nx * 1.25;
  const hy = sh + 0.27;
  st([[nx, sh], [hx, hy - 0.08]], 0.12, m.skin);
  g.fillStyle = m.skin;
  g.beginPath();
  g.ellipse(hx, Y(hy), 0.125, 0.155, 0, 0, 7);
  g.fill();
  g.fillStyle = m.hair;
  g.beginPath();
  g.ellipse(
    hx - 0.03 * m.face,
    Y(hy + 0.05),
    0.135,
    0.125,
    0,
    Math.PI * (m.face > 0 ? 0.92 : 1.02),
    Math.PI * (m.face > 0 ? 1.98 : 2.08)
  );
  g.lineTo(hx - 0.13 * m.face, Y(hy - 0.05));
  g.fill();
  g.restore();
}

/** Dibuja un cuadro completo: fondo, cancha, porterías, jugadores, balón y overlays de gol/corte. */
export function renderFrame(canvas: HTMLCanvasElement, engine: MatchEngine) {
  if (!canvas.getContext) return;
  const W0 = canvas.clientWidth;
  const H0 = canvas.clientHeight;
  if (!W0 || !H0) return;
  const r = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.round(W0 * r);
  const H = Math.round(H0 * r);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const g = canvas.getContext("2d");
  if (!g) return;
  const F = H * 2.55;
  const C = Math.cos(0.4);
  const S = Math.sin(0.4);

  const span = (W * 50) / F;
  const room = Math.max(3, 35 - span / 2);
  const want =
    30 +
    Math.max(
      -room,
      Math.min(
        room,
        (engine.ball.x - 30) * (span < 35 ? 1 : 0.8) + (engine.mouse ? (engine.mouse[0] - 0.5) * 5 : 0)
      )
    );
  engine.cx += (want - engine.cx) * (span < 35 ? 0.075 : 0.045);
  const cx = engine.cx;

  const pr: Project = (x, y, z = 0) => {
    const dy = 66 - y;
    const f = dy * C + (20 - z) * S;
    const u = dy * S - (20 - z) * C;
    return [W / 2 + (F * (x - cx)) / f, H * 0.27 + F * (0.107 - u / f), F / f];
  };

  const poly = (pts: number[][], fill: string | null, line?: string | null, w?: number) => {
    g.beginPath();
    pts.forEach((p, i) => {
      const q = pr(p[0], p[1], p[2] || 0);
      if (i) g.lineTo(q[0], q[1]);
      else g.moveTo(q[0], q[1]);
    });
    if (fill) {
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    }
    if (line) {
      g.strokeStyle = line;
      g.lineWidth = w ?? 1;
      g.stroke();
    }
  };

  g.lineJoin = g.lineCap = "round";
  g.fillStyle = "#06170f";
  g.fillRect(0, 0, W, H);

  // palmeras, postes y malla del fondo
  for (let i = 0; i < 9; i++) {
    const x = -14 + i * 11 + (i % 3) * 2;
    const h = 2.7 + ((i * 5) % 4) * 0.28;
    const a = pr(x, -8, 0);
    const b = pr(x + 0.5, -8, h);
    const k = a[2];
    g.strokeStyle = "#1b5236";
    g.lineWidth = 0.24 * k;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.quadraticCurveTo(a[0] - 0.4 * k, (a[1] + b[1]) / 2, b[0], b[1]);
    g.stroke();
    g.lineWidth = 0.2 * k;
    for (let j = 0; j < 7; j++) {
      const t = Math.PI * (j / 6) + Math.sin(engine.time * 0.9 + i) * 0.05;
      const ex = b[0] + Math.cos(t) * 1.9 * k;
      const ey = b[1] - Math.sin(t) * 0.9 * k + 0.6 * k;
      g.beginPath();
      g.moveTo(b[0], b[1]);
      g.quadraticCurveTo(b[0] + Math.cos(t) * 1.1 * k, b[1] - Math.sin(t) * 1.2 * k - 0.3 * k, ex, ey);
      g.stroke();
    }
  }
  for (const x of [4, 30, 56]) {
    const a = pr(x, -8, 0);
    const b = pr(x, -8, 4.3);
    const k = b[2];
    g.strokeStyle = "#35594a";
    g.lineWidth = 0.18 * k;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    const glow = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], 7 * k);
    glow.addColorStop(0, "rgba(255,238,190,0.5)");
    glow.addColorStop(0.25, "rgba(255,238,190,0.13)");
    glow.addColorStop(1, "rgba(255,238,190,0)");
    g.fillStyle = glow;
    g.fillRect(b[0] - 7 * k, b[1] - 7 * k, 14 * k, 14 * k);
    g.fillStyle = "#fff6dc";
    for (const o of [-0.95, -0.3, 0.35]) g.fillRect(b[0] + o * k, b[1] - 0.25 * k, 0.55 * k, 0.5 * k);
  }
  poly(
    [
      [-40, -4],
      [100, -4],
      [100, 60],
      [-40, 60],
    ],
    "#0b3a22"
  );

  // gente en la banda
  for (let i = 0; i < 46; i++) {
    const x = -16 + i * 2 + ((i * 7) % 5) * 0.25;
    if (i % 6 === 4) continue;
    const hop = engine.goal && engine.goal.done ? Math.abs(Math.sin(engine.time * 8 + i)) * 0.5 : 0;
    const p = pr(x, -3.6, 0.55 + hop);
    const k = p[2];
    g.fillStyle = ["#2c6b49", "#7f5a1c", "#3f7f5c", "#a8b8ae", "#1f5236"][i % 5];
    g.beginPath();
    g.ellipse(p[0], p[1] - 0.2 * k, 0.34 * k, 0.6 * k, 0, 0, 7);
    g.fill();
    g.fillStyle = ["#8d5a3c", "#c68a5f", "#6d432c"][i % 3];
    g.beginPath();
    g.arc(p[0], p[1] - 1 * k, 0.22 * k, 0, 7);
    g.fill();
  }

  // vallas
  poly(
    [
      [-40, -2, 0],
      [100, -2, 0],
      [100, -2, 0.95],
      [-40, -2, 0.95],
    ],
    "#09090b"
  );
  {
    const p = pr(cx, -2, 0.24);
    const k = p[2];
    g.font = `800 ${(0.72 * k).toFixed(1)}px 'Saira Semi Condensed', Urbanist, sans-serif`;
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    for (let i = 0; i < 12; i++) {
      const q = pr(-38 + i * 12 + 0.8 - ((engine.time * 0.6) % 48) + 24, -2, 0.24);
      g.fillStyle = i % 2 ? "#fafafa" : "#ffb224";
      g.fillText(BOARD_TEXT[i % 4], q[0], q[1]);
    }
  }

  // pasto
  for (let i = 0; i < 12; i++) {
    poly(
      [
        [i * 5, 0],
        [i * 5 + 5, 0],
        [i * 5 + 5, 38],
        [i * 5, 38],
      ],
      i % 2 ? "#12703b" : "#0f6334"
    );
  }
  const L = "#e3f3e9";
  const lw = (0.13 * F) / 50;
  const line = (p: number[][]) => poly(p, null, L, lw);
  line([
    [0, 0],
    [60, 0],
    [60, 38],
    [0, 38],
    [0, 0],
  ]);
  line([
    [30, 0],
    [30, 38],
  ]);
  const ring: number[][] = [];
  for (let i = 0; i <= 40; i++) {
    ring.push([30 + Math.cos((i / 20) * Math.PI) * 5, 19 + Math.sin((i / 20) * Math.PI) * 5]);
  }
  line(ring);
  for (const s of [0, 1]) {
    const X = (x: number) => (s ? 60 - x : x);
    line([
      [X(0), 9],
      [X(9), 9],
      [X(9), 29],
      [X(0), 29],
    ]);
    const p = pr(X(7), 19, 0);
    g.fillStyle = L;
    g.beginPath();
    g.ellipse(p[0], p[1], 0.2 * p[2], 0.1 * p[2], 0, 0, 7);
    g.fill();
  }

  // luz sobre la cancha
  const light = g.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, W * 0.62);
  light.addColorStop(0, "rgba(255,246,214,0.08)");
  light.addColorStop(1, "rgba(3,16,9,0.42)");
  g.fillStyle = light;
  g.fillRect(0, 0, W, H);

  // porterías
  const frame = (s: 0 | 1) => {
    const X = (d: number) => (s ? 60 + d : -d);
    const amp = engine.net[s] * Math.sin(engine.time * 17) * 0.45 + engine.net[s] * 0.7;
    const P = (d: number, y: number, z: number) => pr(X(d), y, z);
    g.strokeStyle = "rgba(227,243,233,0.42)";
    g.lineWidth = Math.max(1, (0.035 * F) / 50);
    const seg = (pts: [number, number, number][]) => {
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.stroke();
    };
    const back = (y: number, z: number) =>
      P(1.9 - z * 0.35 + amp * Math.sin(((y - 16) / 6) * Math.PI) * Math.sin(Math.min(1, z / 2.2) * 2.2), y, z);
    for (let y = 16; y <= 22.01; y += 0.5) {
      const c: [number, number, number][] = [];
      for (let z = 0; z <= 2.21; z += 0.44) c.push(back(y, z));
      c.push(P(0, y, 2.2));
      seg(c);
    }
    for (let z = 0; z <= 2.21; z += 0.44) {
      const c: [number, number, number][] = [P(0, 16, z)];
      for (let y = 16; y <= 22.01; y += 0.5) c.push(back(y, z));
      c.push(P(0, 22, z));
      seg(c);
    }
    g.strokeStyle = "#ffffff";
    g.lineWidth = (0.15 * F) / 50;
    seg([P(0, 16, 0), P(0, 16, 2.2), P(0, 22, 2.2), P(0, 22, 0)]);
  };

  // sombras de los reflectores
  const bl = engine.ball;
  g.fillStyle = "rgba(3,18,10,0.3)";
  for (const m of engine.men) {
    const p = pr(m.x, m.y, 0);
    const k = p[2];
    for (const d of [-1, 0.75]) {
      g.beginPath();
      g.ellipse(p[0] + d * 0.75 * k, p[1] + 0.2 * k, 0.95 * k, 0.13 * k, d * 0.24, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.ellipse(p[0], p[1], 0.42 * k, 0.16 * k, 0, 0, 7);
    g.fill();
    m.sx = p[0] / W;
    m.sy = p[1] / H;
  }
  {
    const p = pr(bl.x, bl.y, 0);
    const k = p[2];
    g.fillStyle = "rgba(3,18,10,0.5)";
    g.beginPath();
    g.ellipse(p[0], p[1], 0.3 * k, 0.12 * k, 0, 0, 7);
    g.fill();
  }
  if (bl.own && bl.own.team === 0) {
    const p = pr(bl.own.x, bl.own.y, 0);
    const k = p[2];
    g.strokeStyle = "#ffb224";
    g.lineWidth = 0.09 * k;
    g.beginPath();
    g.ellipse(p[0], p[1], 0.75 * k, 0.3 * k, 0, 0, 7);
    g.stroke();
  }

  const all: [number, () => void][] = engine.men.map((m) => [m.y, () => drawMan(g, m, pr, engine)]);
  all.push(
    [bl.y + 0.02, () => drawBall(g, pr, engine)],
    [16, () => frame(0)],
    [16, () => frame(1)]
  );
  all.sort((a, b) => a[0] - b[0]).forEach((a) => a[1]());

  // gol y corte de cámara
  if (engine.goal && engine.goal.done && engine.goal.t < 1.9) {
    const t = Math.min(1, engine.goal.t * 3.2);
    const e = 1 - Math.pow(1 - t, 3);
    const z = Math.min(H * 0.4, W * 0.24);
    const out = Math.min(1, Math.max(0, (engine.goal.t - 1.5) / 0.4));
    g.save();
    g.globalAlpha = e * (1 - out);
    g.translate(W * 0.36, H * 0.5);
    g.scale(1.5 - 0.5 * e, 1.5 - 0.5 * e);
    g.font = `800 ${z.toFixed(0)}px 'Saira Semi Condensed', Urbanist, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = z * 0.09;
    g.strokeStyle = "#2b1800";
    g.strokeText("¡GOL!", 0, 0);
    g.fillStyle = "#ffb224";
    g.fillText("¡GOL!", 0, 0);
    g.restore();
  }

  if (engine.wipe) {
    const w = engine.wipe;
    const s = H * 0.4;
    const x0 = w < 0.5 ? -s : (w - 0.5) * 2 * (W + s) - s;
    const x1 = w < 0.5 ? w * 2 * (W + s) : W + s;
    g.fillStyle = "#ffb224";
    g.beginPath();
    g.moveTo(x0 + s, 0);
    g.lineTo(x1, 0);
    g.lineTo(x1 - s, H);
    g.lineTo(x0, H);
    g.fill();
  }
}
