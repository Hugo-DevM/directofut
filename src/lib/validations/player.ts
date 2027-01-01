import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

export const POSITIONS = ["Portero", "Defensa", "Medio", "Delantero"] as const;

export type Position = (typeof POSITIONS)[number];

export const playerSchema = z.object({
  firstName: z.string().trim().min(2, "Ingresa el nombre."),
  lastName: z.string().trim().min(2, "Ingresa los apellidos."),
  jerseyNumber: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int()
      .min(0, "El número debe ser entre 0 y 99.")
      .max(99, "El número debe ser entre 0 y 99.")
      .optional(),
  ),
  position: z.preprocess(emptyToUndefined, z.enum(POSITIONS).optional()),
});

export type PlayerInput = z.infer<typeof playerSchema>;
