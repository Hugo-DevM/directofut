import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email("Correo inválido.");
const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres.");
const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Ingresa tu nombre completo.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Ingresa tu contraseña."),
});

export const registerOrganizerSchema = z.object({
  fullName: fullNameSchema,
  email: emailSchema,
  password: passwordSchema,
  organizationName: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre de tu organización."),
});

export const registerCaptainSchema = z.object({
  fullName: fullNameSchema,
  email: emailSchema,
  password: passwordSchema,
  teamName: z.string().trim().min(2, "Ingresa el nombre de tu equipo."),
});

export const inviteMemberSchema = z.object({
  email: emailSchema,
  role: z.enum(["manager", "referee"], {
    error: "Selecciona un rol válido.",
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterOrganizerInput = z.infer<typeof registerOrganizerSchema>;
export type RegisterCaptainInput = z.infer<typeof registerCaptainSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
