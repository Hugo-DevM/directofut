import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

const optionalText = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional(),
);

const optionalUuid = z.preprocess(
  emptyToUndefined,
  z.string().uuid().optional(),
);

export const venueSchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre de la instalación."),
  address: optionalText,
});

export const fieldSchema = z.object({
  name: z.string().trim().min(1, "Ingresa el nombre de la cancha."),
});

export const matchdaySchema = z.object({
  number: z.coerce.number().int().positive("Ingresa un número de jornada válido."),
  name: optionalText,
});

export const matchSchema = z
  .object({
    homeRegistrationId: z.string().uuid("Selecciona el equipo local."),
    awayRegistrationId: z.string().uuid("Selecciona el equipo visitante."),
    fieldId: optionalUuid,
    scheduledAt: z.preprocess(emptyToUndefined, z.string().optional()),
    refereeId: optionalUuid,
    notes: optionalText,
  })
  .refine((data) => data.homeRegistrationId !== data.awayRegistrationId, {
    message: "El equipo local y el visitante deben ser distintos.",
    path: ["awayRegistrationId"],
  });

export const rescheduleMatchSchema = z.object({
  fieldId: optionalUuid,
  scheduledAt: z.preprocess(emptyToUndefined, z.string().optional()),
  refereeId: optionalUuid,
  notes: optionalText,
});

export const MATCH_STATUS_OPTIONS = [
  "programado",
  "confirmado",
  "jugado",
  "suspendido",
  "cancelado",
] as const;

export type VenueInput = z.infer<typeof venueSchema>;
export type FieldInput = z.infer<typeof fieldSchema>;
export type MatchdayInput = z.infer<typeof matchdaySchema>;
export type MatchInput = z.infer<typeof matchSchema>;
export type RescheduleMatchInput = z.infer<typeof rescheduleMatchSchema>;
