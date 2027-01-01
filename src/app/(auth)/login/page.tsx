"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { AuthPasswordField, AuthTextField, AUTH_ALT_BUTTON, AUTH_SUBMIT_BUTTON } from "@/components/auth/auth-fields";
import { AuthSceneShell } from "@/components/auth/auth-scene-shell";
import { GoalkeeperScene, type GoalkeeperResultSignal } from "@/components/auth/goalkeeper-scene";

import { signIn } from "../actions";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(signIn, null);

  const [focus, setFocus] = useState<"mail" | "pass" | "">("");
  const [mailLength, setMailLength] = useState(0);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [resultSignal, setResultSignal] = useState<GoalkeeperResultSignal>();
  const nonceRef = useRef(0);

  useEffect(() => {
    if (state?.error) {
      nonceRef.current += 1;
      setResultSignal({ type: "fail", nonce: nonceRef.current });
    }
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;

    const eM = EMAIL_RE.test(email) ? "" : "Escribe un correo completo, como tu@correo.com.";
    const eP = password.length >= 8 ? "" : "La contraseña lleva mínimo 8 caracteres.";
    setEmailError(eM);
    setPasswordError(eP);

    nonceRef.current += 1;
    if (eM || eP) {
      event.preventDefault();
      setResultSignal({ type: "fail", nonce: nonceRef.current });
    } else {
      setResultSignal({ type: "ok", nonce: nonceRef.current });
    }
  }

  return (
    <AuthSceneShell
      scene={
        <GoalkeeperScene
          focus={focus}
          mailLength={mailLength}
          show={passwordVisible}
          resultSignal={resultSignal}
        />
      }
      heading="Entra a tu liga"
      subheading={
        <>
          ¿Primera vez aquí?{" "}
          <Link href="/registro" className="inline-block py-2 font-extrabold underline underline-offset-4">
            Crea tu cuenta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} action={formAction} noValidate className="flex flex-col gap-3.5">
        <AuthTextField
          name="email"
          label="Correo"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          error={emailError}
          onFocus={() => setFocus("mail")}
          onBlur={() => setFocus("")}
          onChange={(e) => {
            setMailLength(e.target.value.length);
            if (emailError) setEmailError("");
          }}
        />
        <AuthPasswordField
          name="password"
          label="Contraseña"
          autoComplete="current-password"
          error={passwordError}
          onValueChange={() => {
            if (passwordError) setPasswordError("");
          }}
          onVisibilityChange={setPasswordVisible}
          onFocus={() => setFocus("pass")}
          onBlur={() => setFocus("")}
        />

        <a
          href="#recuperar"
          className="-mt-2 self-start py-2 text-[17px] font-bold underline underline-offset-4"
        >
          ¿Olvidaste tu contraseña?
        </a>

        {state?.error ? (
          <p role="alert" className="text-sm font-semibold text-[#b42318]">
            {state.error}
          </p>
        ) : null}

        <button type="submit" disabled={isPending} className={AUTH_SUBMIT_BUTTON}>
          {isPending ? "Entrando..." : "Entrar"}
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
