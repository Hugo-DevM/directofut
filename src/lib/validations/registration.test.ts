import { describe, expect, it } from "vitest";

import { canRequestRegistration } from "./registration";

describe("canRequestRegistration", () => {
  it("permite solicitar inscripción con inscripciones abiertas", () => {
    expect(canRequestRegistration("inscripciones_abiertas")).toBe(true);
  });

  it("permite solicitar inscripción con el torneo ya en curso (decisión 8)", () => {
    expect(canRequestRegistration("en_curso")).toBe(true);
  });

  it("rechaza solicitar inscripción a un torneo en borrador", () => {
    expect(canRequestRegistration("borrador")).toBe(false);
  });

  it("rechaza solicitar inscripción a un torneo finalizado", () => {
    expect(canRequestRegistration("finalizado")).toBe(false);
  });

  it("rechaza solicitar inscripción a un torneo cancelado", () => {
    expect(canRequestRegistration("cancelado")).toBe(false);
  });
});
