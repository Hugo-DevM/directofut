"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { AuthPasswordField, AuthTextField, AUTH_ALT_BUTTON, AUTH_SUBMIT_BUTTON } from "@/components/auth/auth-fields";
import { AuthSceneShell } from "@/components/auth/auth-scene-shell";
import { KitScene, type KitResultSignal } from "@/components/auth/kit-scene";

import { signUpOrganizer } from "../../actions";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function RegistroOrganizadorPage() {
  const [state, formAction, isPending] = useActionState(signUpOrganizer, null);

  const [organizationName, setOrganizationName] = useState("");
  const [nameError, setNameError] = useState("");
  const [orgError, setOrgError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [resultSignal, setResultSignal] = useState<KitResultSignal>();
  const nonceRef = useRef(0);

  useEffect(() => {
    if (state?.error) {
      nonceRef.current += 1;
      setResultSignal({ type: "fail", nonce: nonceRef.current });
    }
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const fullName = (form.elements.namedItem("fullName") as HTMLInputElement).value;
    const org = (form.elements.namedItem("organizationName") as HTMLInputElement).value;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;

    const eN = fullName.trim() ? "" : "Escribe tu nombre.";
    const eO = org.trim() ? "" : "Ponle nombre a tu liga.";
    const eM = EMAIL_RE.test(email) ? "" : "Escribe un correo completo, como tu@correo.com.";
    const eP = password.length >= 8 ? "" : "La contraseña lleva mínimo 8 caracteres.";
    setNameError(eN);
    setOrgError(eO);
    setEmailError(eM);
    setPasswordError(eP);

    nonceRef.current += 1;
    if (eN || eO || eM || eP) {
      event.preventDefault();
      setResultSignal({ type: "fail", nonce: nonceRef.current });
    } else {
      setResultSignal({ type: "ok", nonce: nonceRef.current });
    }
  }

  return (
    <AuthSceneShell
      scene={<KitScene role="organizador" primaryText={organizationName} resultSignal={resultSignal} />}
      heading="Crea tu organización"
      subheading={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="inline-block py-2 font-extrabold underline underline-offset-4">
            Entra aquí
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} action={formAction} noValidate className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
          <AuthTextField
            name="fullName"
            label="Tu nombre completo"
            autoComplete="name"
            error={nameError}
            onChange={() => {
              if (nameError) setNameError("");
            }}
          />
          <AuthTextField
            name="organizationName"
            label="Nombre de tu organización"
            placeholder="Liga de los Martes"
            error={orgError}
            onChange={(e) => {
              setOrganizationName(e.target.value);
              if (orgError) setOrgError("");
            }}
          />
        </div>
        <AuthTextField
          name="email"
          label="Correo"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          error={emailError}
          onChange={() => {
            if (emailError) setEmailError("");
          }}
        />
        <AuthPasswordField
          name="password"
          label="Contraseña"
          autoComplete="new-password"
          error={passwordError}
          onValueChange={() => {
            if (passwordError) setPasswordError("");
          }}
        />

        <p className="-mt-1 text-sm text-zinc-600">
          Al crear tu cuenta aceptas los{" "}
          <a href="#terminos" className="font-bold">
            términos
          </a>{" "}
          y el{" "}
          <a href="#privacidad" className="font-bold">
            aviso de privacidad
          </a>
          .
        </p>

        {state?.error ? (
          <p role="alert" className="text-sm font-semibold text-[#b42318]">
            {state.error}
          </p>
        ) : null}

        <button type="submit" disabled={isPending} className={AUTH_SUBMIT_BUTTON}>
          {isPending ? "Creando..." : "Crear organización"}
        </button>

        <div className="flex items-center gap-3.5 font-semibold text-zinc-600">
          <span aria-hidden="true" className="h-px flex-1 bg-zinc-300" />
          o
          <span aria-hidden="true" className="h-px flex-1 bg-zinc-300" />
        </div>
        <button type="button" className={AUTH_ALT_BUTTON}>
          Continuar con Google
        </button>
      </form>
    </AuthSceneShell>
  );
}
