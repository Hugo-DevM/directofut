import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

export const requestRegistrationSchema = z.object({
  tournamentId: z.string().uuid("Torneo inválido."),
});

// Decisión 8: se permite inscribirse incluso con el torneo ya iniciado,
// nunca si sigue en borrador o ya terminó/se canceló.
export const OPEN_FOR_REGISTRATION_STATUSES = [
  "inscripciones_abiertas",
  "en_curso",
] as const;

export function canRequestRegistration(tournamentStatus: string): boolean {
  return (OPEN_FOR_REGISTRATION_STATUSES as readonly string[]).includes(
    tournamentStatus,
  );
}

export const rejectRegistrationSchema = z.object({
  reason: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
});

export const confirmPaymentSchema = z.object({
  amount: z.coerce.number().positive("Ingresa un monto válido."),
  method: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).optional(),
  ),
  reference: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).optional(),
  ),
  notes: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
});

export type RequestRegistrationInput = z.infer<
  typeof requestRegistrationSchema
>;
export type RejectRegistrationInput = z.infer<typeof rejectRegistrationSchema>;
export type ConfirmPaymentInput = z.infer<typeof confirmPaymentSchema>;
