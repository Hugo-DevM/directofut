import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

export const refereeFeeSchema = z.object({
  teamRegistrationId: z.string().uuid("Selecciona el equipo."),
  amount: z.coerce.number().min(0, "El importe no puede ser negativo."),
  notes: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
});

export const refereePaymentSchema = z.object({
  feeId: z.string().uuid("Arbitraje inválido."),
  amount: z.coerce.number().positive("Ingresa un monto válido."),
  method: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  reference: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  notes: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
});

export type RefereeFeeInput = z.infer<typeof refereeFeeSchema>;
export type RefereePaymentInput = z.infer<typeof refereePaymentSchema>;
