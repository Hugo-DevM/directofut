const ORG_ROLE_LABELS: Record<string, string> = {
  owner: "Dueño",
  manager: "Gestor",
  referee: "Árbitro",
};

export function roleLabel(role: string) {
  return ORG_ROLE_LABELS[role] ?? role;
}
