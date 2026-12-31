import {
  FORMAT_OPTIONS,
  LEVEL_OPTIONS,
  SEX_OPTIONS,
} from "@/lib/validations/tournament";

export const FORMAT_LABELS: Record<(typeof FORMAT_OPTIONS)[number], string> = {
  round_robin_1: "Todos contra todos (una vuelta)",
  round_robin_2: "Todos contra todos (dos vueltas)",
  knockout: "Eliminación directa",
};

export const SEX_LABELS: Record<(typeof SEX_OPTIONS)[number], string> = {
  varonil: "Varonil",
  femenil: "Femenil",
  mixto: "Mixto",
};

export const LEVEL_LABELS: Record<(typeof LEVEL_OPTIONS)[number], string> = {
  bajo: "Bajo",
  intermedio: "Intermedio",
  avanzado: "Avanzado",
  libre: "Libre",
};

const STATUS_LABELS: Record<string, string> = {
  borrador: "Borrador",
  inscripciones_abiertas: "Inscripciones abiertas",
  en_curso: "En curso",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}

const STATUS_TONES: Record<string, "amber" | "forest" | "neutral" | "red"> = {
  borrador: "neutral",
  inscripciones_abiertas: "amber",
  en_curso: "forest",
  finalizado: "neutral",
  cancelado: "red",
};

export function statusTone(status: string) {
  return STATUS_TONES[status] ?? "neutral";
}
