"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthSceneShell } from "@/components/auth/auth-scene-shell";
import { KitScene, type KitRole } from "@/components/auth/kit-scene";

function RoleCard({
  href,
  title,
  description,
  active,
  onPreview,
}: {
  href: string;
  title: string;
  description: string;
  active: boolean;
  onPreview: () => void;
}) {
  return (
    <Link
      href={href}
      onMouseEnter={onPreview}
      onFocus={onPreview}
      className={`flex min-h-[76px] flex-col justify-center gap-0.5 rounded-2xl border-2 px-4 py-3 transition-colors ${
        active ? "border-forest bg-forest text-white" : "border-zinc-300 bg-white text-foreground hover:border-forest/60"
      }`}
    >
      <span className="text-lg leading-[1.2] font-extrabold">{title}</span>
      <span className="text-base leading-[1.25]">{description}</span>
    </Link>
  );
}

export default function RegistroPage() {
  const [preview, setPreview] = useState<KitRole>("organizador");

  return (
    <AuthSceneShell
      scene={<KitScene role={preview} primaryText="" />}
      heading="Crea tu cuenta"
      subheading={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="inline-block py-2 font-extrabold underline underline-offset-4">
            Entra aquí
          </Link>
        </>
      }
    >
      <fieldset className="m-0 flex min-w-0 flex-col gap-[7px] border-0 p-0">
        <legend className="mb-1 p-0 text-base font-bold">¿Qué vas a hacer?</legend>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <RoleCard
            href="/registro/organizador"
            title="Organizo"
            description="Llevo una liga"
            active={preview === "organizador"}
            onPreview={() => setPreview("organizador")}
          />
          <RoleCard
            href="/registro/equipo"
            title="Juego"
            description="Estoy en un equipo"
            active={preview === "equipo"}
            onPreview={() => setPreview("equipo")}
          />
        </div>
      </fieldset>
    </AuthSceneShell>
  );
}
