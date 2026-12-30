export type Team = {
  code: string;
  name: string;
  crest: string;
  ink: string;
};

export const TEAMS = {
  L: { code: "L", name: "Local", crest: "#0f7a3d", ink: "#ffffff" },
  V: { code: "V", name: "Visita", crest: "#09090b", ink: "#ffffff" },
  C: { code: "C", name: "Equipo C", crest: "#ffb224", ink: "#2b1800" },
  D: { code: "D", name: "Equipo D", crest: "#52525b", ink: "#ffffff" },
  E: { code: "E", name: "Equipo E", crest: "#0b3a22", ink: "#ffffff" },
  F: { code: "F", name: "Equipo F", crest: "#a1a1aa", ink: "#09090b" },
} as const satisfies Record<string, Team>;
