import { Ball3D } from "./ball";
import type { Ball, FlyKind, Goal, Player, Team } from "./types";

const BASE: [number, number][] = [
  [1.5, 19],
  [15, 9],
  [15, 29],
  [27, 19],
  [37, 8],
  [37, 30],
  [46, 19],
];

const SKINS = ["#8d5a3c", "#c68a5f", "#6d432c", "#e0ac82"];
const HAIRS = ["#1a1210", "#2b1a12", "#0d0d0d"];
const NUMBERS = [1, 4, 3, 8, 7, 11, 10];

/**
 * Simulación del partido de fut 7, portada de directofut-landing.dc.html.
 * No depende de React: el hook la hace avanzar con requestAnimationFrame y
 * solo informa a React cuando el balón entra (onGoal), no en cada cuadro.
 */
export class MatchEngine {
  men: Player[] = [];
  ball: Ball;
  ballGeometry = new Ball3D();
  goal: Goal | null = null;
  time = 0;
  cx = 30;
  mouse: [number, number] | null = null;
  net: [number, number] = [0, 0];
  wipe = 0;
  press = 0;
  private seed = 7;
  private onGoal: () => void;

  constructor(onGoal: () => void) {
    this.onGoal = onGoal;
    for (const team of [0, 1] as Team[]) {
      BASE.forEach((b, i) => {
        this.men.push({
          team,
          i,
          gk: i === 0,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          ph: i * 1.7 + team,
          face: team ? -1 : 1,
          kick: 0,
          dive: 0,
          joy: 0,
          pace: 0.92 + ((i * 37 + team * 11) % 10) / 55,
          skin: SKINS[(i * 3 + team) % 4],
          hair: HAIRS[(i + team) % 3],
          n: NUMBERS[i],
        });
      });
    }
    this.ball = { x: 30, y: 19, z: 0, fly: null, own: null, held: 0, wait: 0.9 };
    this.kickoff(0);
  }

  private rnd() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  home(m: Player): [number, number] {
    const b = BASE[m.i];
    return m.team ? [60 - b[0], 38 - b[1]] : b;
  }

  kickoff(team: Team) {
    this.men.forEach((m) => {
      const h = this.home(m);
      m.x = m.team ? Math.max(31, h[0]) : Math.min(29, h[0]);
      m.y = h[1];
      m.vx = m.vy = 0;
      m.kick = m.dive = m.joy = 0;
      m.face = m.team ? -1 : 1;
    });
    const o = this.men[team * 7 + 6];
    o.x = team ? 30.6 : 29.4;
    o.y = 19;
    this.ball = { x: 30, y: 19, z: 0, fly: null, own: o, held: 0, wait: 0.9 };
    this.goal = null;
    this.press = 0;
  }

  warmUp(frames = 90, dt = 0.033) {
    for (let i = 0; i < frames; i++) this.play(dt);
  }

  move(nx: number, ny: number) {
    this.mouse = [nx, ny];
  }

  leave() {
    this.mouse = null;
  }

  /** Un Local tira a gol: si ya hay un gol en curso, no hace nada. */
  strike() {
    if (this.goal) return;
    const b = this.ball;
    let p = b.own && b.own.team === 0 && !b.own.gk ? b.own : null;
    if (!p) {
      p = this.men
        .filter((m) => m.team === 0 && !m.gk)
        .sort((q, r) => Math.hypot(q.x - b.x, q.y - b.y) - Math.hypot(r.x - b.x, r.y - b.y))[0];
    }
    if (b.own !== p) {
      p.x += (b.x - p.x) * 0.8;
      p.y += (b.y - p.y) * 0.8;
      b.z = 0;
    }
    const side = this.rnd() < 0.5 ? -1 : 1;
    const d = 60 - b.x;
    this.goal = { t: 0, by: p, side, done: false };
    this.send(p, 61.2, 19 + side * 2.3, Math.min(5, d * 0.13), 27, null, "goal");
    b.fly!.z1 = 1.5;
    const k = this.men[7];
    k.dive = 0.001;
    k.side = side;
  }

  private send(
    from: Player,
    x: number,
    y: number,
    h: number,
    speed: number,
    to: Player | null,
    kind: FlyKind
  ) {
    const b = this.ball;
    const d = Math.hypot(x - b.x, y - b.y);
    from.kick = 1;
    from.face = Math.sign(x - b.x) || from.face;
    b.fly = {
      x0: b.x,
      y0: b.y,
      z0: b.z,
      x,
      y,
      h,
      t: 0,
      T: Math.max(0.35, d / speed),
      to,
      kind,
      from,
      tried: [],
    };
    b.own = null;
    b.held = 0;
    this.press = 0;
  }

  play(dt: number) {
    this.time += dt;
    const b = this.ball;
    const men = this.men;
    this.net = [this.net[0] * Math.exp(-dt * 2.2), this.net[1] * Math.exp(-dt * 2.2)];

    if (this.goal && this.goal.done) {
      this.goal.t += dt;
      if (this.goal.t > 3 && !this.goal.cut) {
        this.goal.cut = true;
        this.wipe = 0.001;
      }
    }
    if (this.wipe) {
      const w = this.wipe;
      this.wipe += dt * 1.5;
      if (w < 0.5 && this.wipe >= 0.5) {
        this.kickoff(1);
        this.cx = 30;
      }
      if (this.wipe >= 1) this.wipe = 0;
    }

    if (b.fly) {
      const f = b.fly;
      f.t += dt / f.T;
      const t = Math.min(1, f.t);
      const px = b.x;
      const py = b.y;
      b.x = f.x0 + (f.x - f.x0) * t;
      b.y = f.y0 + (f.y - f.y0) * t;
      b.z = f.z0 * (1 - t) + (f.z1 || 0) * t + 4 * f.h * t * (1 - t);
      this.ballGeometry.roll((b.x - px) * 90, (b.y - py) * 60);
      if (f.kind === "pass" && b.z < 1.3) {
        for (const m of men) {
          if (
            m.team !== f.from.team &&
            !m.gk &&
            !f.tried.includes(m) &&
            Math.hypot(m.x - b.x, m.y - b.y) < 0.9
          ) {
            f.tried.push(m);
            if (this.rnd() < 0.35) {
              this.take(m);
              break;
            }
          }
        }
      }
      if (b.fly && f.t >= 1) {
        if (f.kind === "goal") {
          b.fly = null;
          b.z = 1.2;
          this.net[1] = 1;
          this.goal!.done = true;
          this.onGoal();
          men.forEach((m) => {
            if (m.team === 0) m.joy = 1;
          });
        } else if (f.kind === "save") {
          this.take(f.to!);
          f.to!.dive = 0;
        } else {
          const c = men
            .filter((m) => !m.gk || m === f.to)
            .sort(
              (p, q) =>
                Math.hypot(p.x - b.x, p.y - b.y) -
                (p === f.to ? 1.5 : 0) -
                (Math.hypot(q.x - b.x, q.y - b.y) - (q === f.to ? 1.5 : 0))
            )[0];
          this.take(c);
        }
      }
    } else if (b.own) {
      const o = b.own;
      const sp = Math.hypot(o.vx, o.vy);
      const lead = 0.55 + 0.35 * Math.abs(Math.sin(o.ph)) * Math.min(1, sp / 3);
      const dx = sp > 0.6 ? o.vx / sp : o.face;
      const dy = sp > 0.6 ? o.vy / sp : 0;
      const px = b.x;
      const py = b.y;
      b.x += (o.x + dx * lead - b.x) * Math.min(1, dt * 14);
      b.y += (o.y + dy * lead + 0.05 - b.y) * Math.min(1, dt * 14);
      b.z = 0;
      this.ballGeometry.roll((b.x - px) * 90, (b.y - py) * 60);
      b.held += dt;
      if (b.held > b.wait) this.decide(o);
    } else if (this.goal) {
      b.z = Math.max(0, b.z - dt * 3);
    }

    const own = b.own;
    const team = own ? own.team : b.fly ? b.fly.from.team : 0;
    const chase = [0, 1].map(
      (t) =>
        men
          .filter((m) => m.team === t && !m.gk)
          .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]
    );

    for (const m of men) {
      const dir = m.team ? -1 : 1;
      const h = this.home(m);
      let tx = h[0] + (b.x - 30) * 0.42 + (m.team === team ? 5 : -3) * dir;
      let ty = h[1] + (b.y - 19) * 0.3;
      let v = 4.2;
      tx += Math.sin(this.time * 0.5 + m.i * 2.1 + m.team) * 2.4;
      ty += Math.cos(this.time * 0.43 + m.i * 1.3) * 2;

      if (m.gk) {
        tx = m.team ? 58.6 : 1.4;
        ty = 19 + (b.y - 19) * 0.16;
        v = 3;
        if (m.dive) ty = 19 + (m.side ?? 0) * 2;
        if (own === m) tx += dir * 2;
      } else if (own === m) {
        const foe = men
          .filter((q) => q.team !== m.team)
          .sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
        tx = m.x + dir * 6;
        ty =
          m.y +
          (m.y > foe.y ? 1 : -1) * Math.max(0, 5 - Math.hypot(foe.x - m.x, foe.y - m.y)) +
          (19 - m.y) * 0.12;
        v = 4.6;
      } else if (b.fly && b.fly.to === m) {
        tx = b.fly.x;
        ty = b.fly.y;
        v = 7.5;
      } else if (m === chase[m.team] && m.team !== team && !this.goal) {
        tx = b.x - dir * -0.7;
        ty = b.y;
        v = 5.4;
      }

      if (this.goal && this.goal.done) {
        const g = this.goal.by;
        if (m === g) {
          tx = 55;
          ty = 33;
          v = 6;
        } else if (m.team === 0 && !m.gk) {
          const a = m.i * 1.1;
          tx = g.x + Math.cos(a) * 1.8;
          ty = g.y + Math.sin(a) * 1.5;
          v = 6.5;
        } else {
          tx = m.x;
          ty = m.y;
        }
      }

      tx = Math.max(0.6, Math.min(59.4, tx));
      ty = Math.max(1.2, Math.min(36.8, ty));
      const ddx = tx - m.x;
      const ddy = ty - m.y;
      const d = Math.hypot(ddx, ddy);
      const s = Math.min(v * m.pace, d * 2.2);
      const ax = d > 0.05 ? (ddx / d) * s : 0;
      const ay = d > 0.05 ? (ddy / d) * s : 0;
      const k = Math.min(1, dt * 5);
      m.vx += (ax - m.vx) * k;
      m.vy += (ay - m.vy) * k;
      if (m.kick > 0.45) {
        m.vx *= 0.93;
        m.vy *= 0.93;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const sp2 = Math.hypot(m.vx, m.vy);
      m.ph += dt * (sp2 > 0.25 ? 3.2 + sp2 * 1.55 : 0);
      m.sp = sp2;
      if (Math.abs(m.vx) > 0.7) m.face = Math.sign(m.vx);
      else if (sp2 < 0.4) m.face = Math.sign(b.x - m.x) || m.face;
      m.kick = Math.max(0, m.kick - dt * 2.6);
      if (m.dive) m.dive = Math.min(1, m.dive + dt * 2.4);
    }

    for (let i = 0; i < men.length; i++) {
      for (let j = i + 1; j < men.length; j++) {
        const p = men[i];
        const q = men[j];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < 1.1) {
          const g = (1.1 - d) / 2;
          p.x -= (dx / d) * g;
          p.y -= (dy / d) * g;
          q.x += (dx / d) * g;
          q.y += (dy / d) * g;
        }
      }
    }

    if (own && !own.gk && !this.goal) {
      const c = chase[1 - own.team];
      if (Math.hypot(c.x - b.x, c.y - b.y) < 1.3) {
        this.press += dt;
        if (this.press > 0.7 && this.rnd() < dt * 1.3) {
          c.kick = 0.6;
          this.take(c);
        }
      }
    }
  }

  private take(m: Player) {
    const b = this.ball;
    b.fly = null;
    b.own = m;
    b.held = 0;
    b.wait = m.gk ? 1.1 : 0.55 + this.rnd() * 1.1;
    this.press = 0;
    this.men.forEach((q) => {
      if (!this.goal) q.dive = 0;
    });
  }

  private decide(o: Player) {
    const dir = o.team ? -1 : 1;
    const gx = o.team ? 0 : 60;
    const b = this.ball;
    if (!o.gk && Math.abs(gx - o.x) < 13 && this.rnd() < 0.5) {
      const k = this.men[(1 - o.team) * 7];
      k.side = this.rnd() < 0.5 ? -1 : 1;
      k.dive = 0.001;
      this.send(o, gx - dir * 1.4, 19 + k.side * 1.6, 0.9, 19, k, "save");
      b.fly!.z1 = 0.9;
      return;
    }
    let best: Player | null = null;
    let top = -99;
    for (const m of this.men) {
      if (m.team !== o.team || m === o || m.gk) continue;
      const d = Math.hypot(m.x - o.x, m.y - o.y);
      if (d < 5 || d > 30) continue;
      let open = 9;
      for (const q of this.men) {
        if (q.team !== o.team) {
          const t = Math.max(
            0,
            Math.min(1, ((q.x - o.x) * (m.x - o.x) + (q.y - o.y) * (m.y - o.y)) / (d * d))
          );
          open = Math.min(open, Math.hypot(o.x + (m.x - o.x) * t - q.x, o.y + (m.y - o.y) * t - q.y));
        }
      }
      let s = open * 1.3 + (m.x - o.x) * dir * 0.16 - Math.abs(d - 12) * 0.08 + this.rnd() * 2.5;
      if (o.team === 0 && this.mouse && m.sx !== undefined) {
        s += 7 * (1 - Math.min(1, Math.hypot(m.sx - this.mouse[0], (m.sy! - this.mouse[1]) * 0.5) / 0.35));
      }
      if (s > top) {
        top = s;
        best = m;
      }
    }
    if (!best) {
      b.held = 0;
      return;
    }
    const d = Math.hypot(best.x - o.x, best.y - o.y);
    const T = d / 15;
    this.send(
      o,
      Math.max(1, Math.min(59, best.x + best.vx * T * 0.7 + dir * 0.8)),
      Math.max(1.5, Math.min(36.5, best.y + best.vy * T * 0.7)),
      d > 17 ? 2.6 : 0.12,
      d > 17 ? 14 : 15,
      best,
      "pass"
    );
  }
}
