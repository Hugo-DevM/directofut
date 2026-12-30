const SEG: Record<string, [number, number, number, number]> = {
  a: [1, 0, 6, 2],
  g: [1, 5, 6, 2],
  d: [1, 10, 6, 2],
  f: [0, 1, 2, 5],
  b: [6, 1, 2, 5],
  e: [0, 6, 2, 5],
  c: [6, 6, 2, 5],
};

const NUM = [
  "abcdef",
  "bc",
  "abged",
  "abgcd",
  "fgbc",
  "afgcd",
  "afgedc",
  "abc",
  "abcdefg",
  "abcdfg",
];

/** Rejilla de focos 48×16 para el marcador "{goals}-0". Mismo trazado que directofut-landing.dc.html. */
export function scoreboardDots(goals: number) {
  const digit = ((goals % 10) + 10) % 10;
  const lit = new Set<string>();
  const put = (n: number, ox: number) => {
    for (const k of NUM[n]) {
      const [x, y, w, h] = SEG[k];
      for (let i = 0; i < w; i++) {
        for (let j = 0; j < h; j++) lit.add(`${ox + x + i},${2 + y + j}`);
      }
    }
  };
  put(digit, 9);
  put(0, 31);
  for (let x = 22; x < 26; x++) {
    lit.add(`${x},7`);
    lit.add(`${x},8`);
  }
  let on = "";
  let off = "";
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 48; x++) {
      const d = `M${x + 0.5} ${y + 0.5}h0.001`;
      if (lit.has(`${x},${y}`)) on += d;
      else off += d;
    }
  }
  return { on, off };
}
