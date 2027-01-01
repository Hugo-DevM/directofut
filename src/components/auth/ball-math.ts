/**
 * Geometría del balón de 12 pentágonos (icosaedro truncado, vista simplificada)
 * usada por las escenas animadas de login/registro. Portado 1:1 desde los
 * prototipos .dc.html en `public/directofut 5 direcciones para la landing-project/`.
 */

export type Vec3 = [number, number, number];
export type Mat3 = [Vec3, Vec3, Vec3];

export type BallGeometry = {
  pentPts: Vec3[][];
  seamPts: [Vec3, Vec3][];
};

export type BallPaths = {
  pents: string;
  seams: string;
};

function unit(p: Vec3): Vec3 {
  const l = Math.hypot(...p);
  return [p[0] / l, p[1] / l, p[2] / l];
}

function near(a: Vec3, b: Vec3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2.01;
}

function cut(a: Vec3, b: Vec3): Vec3 {
  return unit([2 * a[0] + b[0], 2 * a[1] + b[1], 2 * a[2] + b[2]]);
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function makeBall(): BallGeometry {
  const g = (1 + Math.sqrt(5)) / 2;
  const V: Vec3[] = [];
  for (const a of [-1, 1]) {
    for (const b of [-g, g]) {
      V.push([0, a, b], [a, b, 0], [b, 0, a]);
    }
  }

  const pentPts = V.map((a) => {
    const c = unit(a);
    const pts = V.filter((b) => b !== a && near(a, b)).map((b) => cut(a, b));
    const u = unit(cross(c, pts[0]));
    const w = cross(c, u);
    return pts
      .slice()
      .sort(
        (p, q) =>
          Math.atan2(dot(p, u), dot(p, w)) - Math.atan2(dot(q, u), dot(q, w)),
      );
  });

  const seamPts: [Vec3, Vec3][] = [];
  V.forEach((a, i) => {
    V.forEach((b, j) => {
      if (j > i && near(a, b)) seamPts.push([cut(a, b), cut(b, a)]);
    });
  });

  return { pentPts, seamPts };
}

export function makeIdentityRotation(): Mat3 {
  return [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
}

export function roll(rot: Mat3, dx: number, dy: number): Mat3 {
  const d = Math.hypot(dx, dy);
  if (d < 0.01) return rot;
  const t = d / 78;
  const x = -dy / d;
  const y = dx / d;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const k = 1 - c;
  const M: Mat3 = [
    [c + x * x * k, x * y * k, y * s],
    [x * y * k, c + y * y * k, -x * s],
    [-y * s, x * s, c],
  ];
  return M.map((m) => [0, 1, 2].map((q) => m[0] * rot[0][q] + m[1] * rot[1][q] + m[2] * rot[2][q])) as Mat3;
}

export function ballPaths(geometry: BallGeometry, rot: Mat3): BallPaths {
  const turn = (p: Vec3): Vec3 => [
    rot[0][0] * p[0] + rot[0][1] * p[1] + rot[0][2] * p[2],
    rot[1][0] * p[0] + rot[1][1] * p[1] + rot[1][2] * p[2],
    rot[2][0] * p[0] + rot[2][1] * p[1] + rot[2][2] * p[2],
  ];
  const flat = (p: Vec3) => {
    const l = p[2] < 0 ? Math.hypot(p[0], p[1]) || 1 : 1;
    return `${((p[0] / l) * 76).toFixed(1)} ${((p[1] / l) * 76).toFixed(1)}`;
  };

  let pents = "";
  for (const f of geometry.pentPts) {
    const q = f.map(turn);
    if (q.some((p) => p[2] > 0)) pents += `M${q.map(flat).join("L")}Z`;
  }

  let seams = "";
  for (const [a, b] of geometry.seamPts) {
    const p = turn(a);
    const q = turn(b);
    if (p[2] > 0 || q[2] > 0) seams += `M${flat(p)}L${flat(q)}`;
  }

  return { pents, seams };
}
