import { describe, expect, it } from "vitest";

import {
  inviteMemberSchema,
  loginSchema,
  registerCaptainSchema,
  registerOrganizerSchema,
} from "./auth";

describe("loginSchema", () => {
  it("acepta correo y contraseña válidos", () => {
    const result = loginSchema.safeParse({
      email: "ana@gmail.com",
      password: "cualquier-cosa",
    });
    expect(result.success).toBe(true);
  });

  it("rechaza correo mal formado", () => {
    const result = loginSchema.safeParse({
      email: "no-es-correo",
      password: "x",
    });
    expect(result.success).toBe(false);
  });

  it("rechaza contraseña vacía", () => {
    const result = loginSchema.safeParse({
      email: "ana@gmail.com",
      password: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("registerOrganizerSchema", () => {
  const valid = {
    fullName: "Ana Organizadora",
    email: "ana@gmail.com",
    password: "password123",
    organizationName: "Liga Vallarta",
  };

  it("acepta datos válidos", () => {
    expect(registerOrganizerSchema.safeParse(valid).success).toBe(true);
  });

  it("rechaza contraseña corta", () => {
    const result = registerOrganizerSchema.safeParse({
      ...valid,
      password: "1234567",
    });
    expect(result.success).toBe(false);
  });

  it("rechaza nombre de organización vacío", () => {
    const result = registerOrganizerSchema.safeParse({
      ...valid,
      organizationName: "",
    });
    expect(result.success).toBe(false);
  });

  it("normaliza el correo a minúsculas", () => {
    const result = registerOrganizerSchema.safeParse({
      ...valid,
      email: "ANA@GMAIL.COM",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("ana@gmail.com");
    }
  });
});

describe("registerCaptainSchema", () => {
  const valid = {
    fullName: "Carlos Capitán",
    email: "carlos@gmail.com",
    password: "password123",
    teamName: "Tigres FC",
  };

  it("acepta datos válidos", () => {
    expect(registerCaptainSchema.safeParse(valid).success).toBe(true);
  });

  it("rechaza nombre de equipo vacío", () => {
    const result = registerCaptainSchema.safeParse({ ...valid, teamName: "" });
    expect(result.success).toBe(false);
  });
});

describe("inviteMemberSchema", () => {
  it("acepta rol manager", () => {
    const result = inviteMemberSchema.safeParse({
      email: "gestor@gmail.com",
      role: "manager",
    });
    expect(result.success).toBe(true);
  });

  it("acepta rol referee", () => {
    const result = inviteMemberSchema.safeParse({
      email: "arbitro@gmail.com",
      role: "referee",
    });
    expect(result.success).toBe(true);
  });

  it("rechaza un rol fuera del enum (ej. owner)", () => {
    const result = inviteMemberSchema.safeParse({
      email: "dueno@gmail.com",
      role: "owner",
    });
    expect(result.success).toBe(false);
  });
});
