import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

export const playerSchema = z.object({
  firstName: z.string().trim().min(2, "Ingresa el nombre."),
  lastName: z.string().trim().min(2, "Ingresa los apellidos."),
  jerseyNumber: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(0).max(99).optional(),
  ),
  position: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).optional(),
  ),
  photoUrl: z.preprocess(
    emptyToUndefined,
    z.string().trim().url("URL inválida.").optional(),
  ),
});

export type PlayerInput = z.infer<typeof playerSchema>;
