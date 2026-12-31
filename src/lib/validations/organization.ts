import { z } from "zod";

function emptyToUndefined(value: unknown) {
  return value === "" || value === null ? undefined : value;
}

const optionalText = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional(),
);

const optionalUrl = z.preprocess(
  emptyToUndefined,
  z.string().trim().url("URL inválida.").optional(),
);

const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.string().trim().email("Correo inválido.").optional(),
);

export const organizationProfileSchema = z.object({
  description: optionalText,
  location: optionalText,
  contactPhone: optionalText,
  contactEmail: optionalEmail,
  websiteUrl: optionalUrl,
  logoUrl: optionalUrl,
});

export type OrganizationProfileInput = z.infer<typeof organizationProfileSchema>;
