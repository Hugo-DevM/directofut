"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { whatsappUrl } from "./contact";

const FIELD_CLASS =
  "min-h-11 w-full rounded-xl border-0 bg-white px-4 text-base text-zinc-950 outline-none placeholder:text-zinc-500";

/**
 * Formulario de prospectos del piloto: no guarda nada en una base de datos
 * propia (no hay una conectada todavía) — arma un mensaje con los datos y
 * abre WhatsApp ya redactado, mismo patrón que el resto del MVP (wa.me).
 */
export function ProspectForm() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const nombre = data.get("nombre");
    const telefono = data.get("telefono");
    const organizacion = data.get("organizacion");
    const ciudad = data.get("ciudad");

    const mensaje = [
      "Hola, quiero apartar mi lugar en el piloto de directofut.",
      `Nombre: ${nombre}`,
      `Teléfono: ${telefono}`,
      `Organización o liga: ${organizacion}`,
      ciudad ? `Ciudad: ${ciudad}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    window.open(whatsappUrl(mensaje), "_blank", "noopener,noreferrer");
    setSent(true);
  };

  if (sent) {
    return (
      <p className="mt-7 text-[#d9eadf]">
        Se abrió WhatsApp con tus datos ya escritos — solo falta que
        presiones enviar. Si no se abrió,{" "}
        <a
          href={whatsappUrl("Hola, quiero apartar mi lugar en el piloto de directofut.")}
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline underline-offset-4"
        >
          escríbenos directo por aquí
        </a>
        .
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cta mt-7 inline-flex min-h-[50px] items-center gap-3 rounded-full bg-amber px-6 font-bold text-amber-ink"
      >
        Apartar mi lugar
        <ArrowRight aria-hidden weight="bold" size={18} />
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7 flex w-full flex-col gap-3">
      <label className="sr-only" htmlFor="prospecto-nombre">
        Tu nombre
      </label>
      <input
        id="prospecto-nombre"
        name="nombre"
        type="text"
        required
        placeholder="Tu nombre"
        className={FIELD_CLASS}
      />
      <label className="sr-only" htmlFor="prospecto-telefono">
        Tu WhatsApp
      </label>
      <input
        id="prospecto-telefono"
        name="telefono"
        type="tel"
        required
        placeholder="Tu WhatsApp"
        className={FIELD_CLASS}
      />
      <label className="sr-only" htmlFor="prospecto-organizacion">
        Nombre de tu liga u organización
      </label>
      <input
        id="prospecto-organizacion"
        name="organizacion"
        type="text"
        required
        placeholder="Nombre de tu liga u organización"
        className={FIELD_CLASS}
      />
      <label className="sr-only" htmlFor="prospecto-ciudad">
        Ciudad (opcional)
      </label>
      <input
        id="prospecto-ciudad"
        name="ciudad"
        type="text"
        placeholder="Ciudad (opcional)"
        className={FIELD_CLASS}
      />
      <button
        type="submit"
        className="cta mt-1 inline-flex min-h-[50px] items-center justify-center gap-3 rounded-full bg-amber px-6 font-bold text-amber-ink"
      >
        Enviar por WhatsApp
        <ArrowRight aria-hidden weight="bold" size={18} />
      </button>
    </form>
  );
}
