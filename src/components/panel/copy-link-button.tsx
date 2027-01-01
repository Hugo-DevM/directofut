"use client";

import { Link as LinkIcon } from "@phosphor-icons/react/dist/ssr";

import { Toast, useToast } from "./layout";

export function CopyLinkButton({ label }: { label: string }) {
  const { message, show } = useToast();

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.href);
    show("Enlace copiado");
  }

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full px-6 font-extrabold shadow-[inset_0_0_0_2px_#d4d4d8] hover:shadow-[inset_0_0_0_2px_currentColor]"
      >
        <LinkIcon aria-hidden size={22} />
        {label}
      </button>
      <Toast message={message} />
    </>
  );
}
