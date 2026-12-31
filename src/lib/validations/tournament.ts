import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

const optionalText = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional(),
);

const optionalDate = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida.")
    .optional(),
);

const optionalPositiveInt = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().positive().optional(),
);

const optionalNonNegativeInt = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().min(0).optional(),
);

const optionalNonNegativeNumber = z.preprocess(
  emptyToUndefined,
  z.coerce.number().min(0).optional(),
);

const optionalUuid = z.preprocess(
  emptyToUndefined,
  z.string().uuid().optional(),
);

const checkboxBoolean = z.preprocess(
  (value) => value === "on" || value === true,
  z.boolean(),
);

export const SEX_OPTIONS = ["varonil", "femenil", "mixto"] as const;
export const LEVEL_OPTIONS = [
  "bajo",
  "intermedio",
  "avanzado",
  "libre",
] as const;
export const FORMAT_OPTIONS = [
  "round_robin_1",
  "round_robin_2",
  "knockout",
] as const;

export const createSeasonSchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre de la temporada."),
  startsOn: optionalDate,
  endsOn: optionalDate,
});

export const tournamentFormSchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre del torneo."),
  seasonId: optionalUuid,
  description: optionalText,
  location: optionalText,
  startsOn: optionalDate,
  endsOn: optionalDate,
  minTeams: optionalPositiveInt,
  maxTeams: optionalPositiveInt,
  format: z.enum(FORMAT_OPTIONS, { error: "Selecciona un formato válido." }),
  pointsWin: z.coerce.number().int().min(0),
  pointsDraw: z.coerce.number().int().min(0),
  pointsLoss: z.coerce.number().int().min(0),
  sex: z.enum(SEX_OPTIONS, { error: "Selecciona una opción válida." }),
  level: z
    .array(z.enum(LEVEL_OPTIONS))
    .min(1, "Selecciona al menos un nivel."),
  ageMin: optionalNonNegativeInt,
  ageMax: optionalNonNegativeInt,
  additionalRules: optionalText,
  registrationFee: optionalNonNegativeNumber,
  registrationInstructions: optionalText,
  useHeadToHeadTiebreaker: checkboxBoolean,
});

export const createTournamentSchema = tournamentFormSchema;
export const updateTournamentSchema = tournamentFormSchema;

export type CreateSeasonInput = z.infer<typeof createSeasonSchema>;
export type TournamentFormInput = z.infer<typeof tournamentFormSchema>;
