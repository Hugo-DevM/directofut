"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

import { signUpOrganizer } from "../../actions";

export default function RegistroOrganizadorPage() {
  const [state, formAction, isPending] = useActionState(
    signUpOrganizer,
    null,
  );

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 px-6 py-16">
      <div>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Crea tu organización
        </h1>
        <p className="mt-1 text-sm text-[var(--foreground)]/70">
          Tu cuenta y tu organización se crean juntas, en un solo paso.
        </p>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <FormField
          name="fullName"
          label="Tu nombre completo"
          autoComplete="name"
        />
        <FormField
          name="organizationName"
          label="Nombre de tu liga u organización"
        />
        <FormField
          name="email"
          label="Correo"
          type="email"
          autoComplete="email"
        />
        <FormField
          name="password"
          label="Contraseña"
          type="password"
          autoComplete="new-password"
        />

        {state?.error ? (
          <p className="text-sm text-red-600">{state.error}</p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 rounded-full bg-[var(--color-amber)] px-6 py-3 font-medium text-[var(--color-amber-ink)] transition disabled:opacity-60"
        >
          {isPending ? "Creando..." : "Crear organización"}
        </button>
      </form>

      <p className="text-sm text-[var(--foreground)]/60">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="underline">
          Inicia sesión
        </Link>
      </p>
    </main>
  );
}
