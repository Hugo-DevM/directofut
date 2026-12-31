import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

const optionalMinute = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().min(0).max(130).optional(),
);

const optionalUuid = z.preprocess(
  emptyToUndefined,
  z.string().uuid().optional(),
);

export const matchResultSchema = z.object({
  homeScore: z.coerce.number().int().min(0, "El marcador no puede ser negativo."),
  awayScore: z.coerce.number().int().min(0, "El marcador no puede ser negativo."),
});

export const matchGoalSchema = z.object({
  teamRegistrationId: z.string().uuid("Selecciona el equipo que anotó."),
  playerId: optionalUuid,
  minute: optionalMinute,
});

export type MatchResultInput = z.infer<typeof matchResultSchema>;
export type MatchGoalInput = z.infer<typeof matchGoalSchema>;
