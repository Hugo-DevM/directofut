"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FormField } from "@/components/auth/form-field";

import { signIn } from "../actions";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(signIn, null);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-6 px-6 py-16">
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        Inicia sesión
      </h1>

      <form action={formAction} className="flex flex-col gap-4">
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
          autoComplete="current-password"
        />

        {state?.error ? (
          <p className="text-sm text-red-600">{state.error}</p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="mt-2 rounded-full bg-[var(--color-amber)] px-6 py-3 font-medium text-[var(--color-amber-ink)] transition disabled:opacity-60"
        >
          {isPending ? "Entrando..." : "Entrar"}
        </button>
      </form>

      <p className="text-sm text-[var(--foreground)]/60">
        ¿No tienes cuenta?{" "}
        <Link href="/registro" className="underline">
          Regístrate
        </Link>
      </p>
    </main>
  );
}
