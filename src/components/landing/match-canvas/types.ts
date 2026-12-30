export type Team = 0 | 1;

export type Player = {
  team: Team;
  i: number;
  gk: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ph: number;
  face: number;
  kick: number;
  dive: number;
  joy: number;
  pace: number;
  skin: string;
  hair: string;
  n: number;
  side?: number;
  sp?: number;
  sx?: number;
  sy?: number;
};

export type FlyKind = "pass" | "save" | "goal";

export type BallFly = {
  x0: number;
  y0: number;
  z0: number;
  x: number;
  y: number;
  h: number;
  t: number;
  T: number;
  to: Player | null;
  kind: FlyKind;
  from: Player;
  tried: Player[];
  z1?: number;
};

export type Ball = {
  x: number;
  y: number;
  z: number;
  fly: BallFly | null;
  own: Player | null;
  held: number;
  wait: number;
};

export type Goal = {
  t: number;
  by: Player;
  side: number;
  done: boolean;
  cut?: boolean;
};

/** Proyección 3D→2D de una coordenada de cancha (metros) a píxeles de canvas. [x, y, escala] */
export type Project = (x: number, y: number, z?: number) => [number, number, number];
