"use client";

import { buildWhatsAppShareUrl } from "@/lib/whatsapp";

export function ShareTournamentButton({
  slug,
  name,
}: {
  slug: string;
  name: string;
}) {
  function handleShare() {
    const url = `${window.location.origin}/torneos/${slug}`;
    const message = `${name} — consulta el torneo en directofut:\n${url}`;
    window.open(buildWhatsAppShareUrl(message), "_blank", "noopener,noreferrer");
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium"
    >
      Compartir
    </button>
  );
}
