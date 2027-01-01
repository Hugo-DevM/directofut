/**
 * No guardamos color/iniciales de escudo — se derivan del nombre del equipo
 * para que `TeamCrest` (public/directofut-panel) tenga algo consistente que
 * mostrar cuando no hay `crest_url`.
 */
const PALETTE: [string, string][] = [
  ["#0f7a3d", "#ffffff"],
  ["#b42318", "#ffffff"],
  ["#1d4f9c", "#ffffff"],
  ["#ffb224", "#2b1800"],
  ["#09090b", "#ffffff"],
  ["#0e7c86", "#ffffff"],
  ["#6b3fa0", "#ffffff"],
  ["#8a5a14", "#ffffff"],
  ["#3f3f46", "#ffffff"],
  ["#c2410c", "#ffffff"],
];

export function teamInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return (words[0] ?? "?").slice(0, 2).toUpperCase();
}

export function teamColors(name: string): { background: string; color: string } {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % PALETTE.length;
  }
  const [background, color] = PALETTE[Math.abs(hash) % PALETTE.length];
  return { background, color };
}
