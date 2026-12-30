type Vec3 = [number, number, number];
type Mat3 = [Vec3, Vec3, Vec3];

const hypot3 = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const unit = (p: Vec3): Vec3 => {
  const l = hypot3(p);
  return [p[0] / l, p[1] / l, p[2] / l];
};
const near = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2.01;
const cut = (a: Vec3, b: Vec3): Vec3 =>
  unit([2 * a[0] + b[0], 2 * a[1] + b[1], 2 * a[2] + b[2]]);
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Balón de 12 pentágonos (icosaedro truncado): gira en 3D según hacia dónde rueda. */
export class Ball3D {
  pentPts: Vec3[][];
  seamPts: [Vec3, Vec3][];
  rot: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  constructor() {
    const g = (1 + Math.sqrt(5)) / 2;
    const V: Vec3[] = [];
    for (const a of [-1, 1]) {
      for (const b of [-g, g]) {
        V.push([0, a, b], [a, b, 0], [b, 0, a]);
      }
    }
    this.pentPts = V.map((a) => {
      const c = unit(a);
      const pts = V.filter((b) => b !== a && near(a, b)).map((b) => cut(a, b));
      const u = unit(cross(c, pts[0]));
      const w = cross(c, u);
      return pts.sort(
        (p, q) => Math.atan2(dot(p, u), dot(p, w)) - Math.atan2(dot(q, u), dot(q, w))
      );
    });
    this.seamPts = [];
    V.forEach((a, i) =>
      V.forEach((b, j) => {
        if (j > i && near(a, b)) this.seamPts.push([cut(a, b), cut(b, a)]);
      })
    );
    this.roll(34, 22);
  }

  roll(dx: number, dy: number) {
    const d = Math.hypot(dx, dy);
    if (d < 0.01) return;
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
    const R = this.rot;
    this.rot = M.map((m) => [0, 1, 2].map((q) => m[0] * R[0][q] + m[1] * R[1][q] + m[2] * R[2][q])) as Mat3;
  }

  paths() {
    const R = this.rot;
    const turn = (p: Vec3): Vec3 => [
      R[0][0] * p[0] + R[0][1] * p[1] + R[0][2] * p[2],
      R[1][0] * p[0] + R[1][1] * p[1] + R[1][2] * p[2],
      R[2][0] * p[0] + R[2][1] * p[1] + R[2][2] * p[2],
    ];
    const flat = (p: Vec3) => {
      const l = p[2] < 0 ? Math.hypot(p[0], p[1]) || 1 : 1;
      return `${((p[0] / l) * 76).toFixed(1)} ${((p[1] / l) * 76).toFixed(1)}`;
    };
    let pents = "";
    let seams = "";
    for (const f of this.pentPts) {
      const q = f.map(turn);
      if (q.some((p) => p[2] > 0)) pents += "M" + q.map(flat).join("L") + "Z";
    }
    for (const [a, b] of this.seamPts) {
      const p = turn(a);
      const q = turn(b);
      if (p[2] > 0 || q[2] > 0) seams += "M" + flat(p) + "L" + flat(q);
    }
    return { pents, seams };
  }
}
