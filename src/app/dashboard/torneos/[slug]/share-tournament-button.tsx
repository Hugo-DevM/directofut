"use client";

import { ShareNetwork } from "@phosphor-icons/react/dist/ssr";

import { BUTTON_GHOST_SM_ON_DARK } from "@/components/dashboard/ui";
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
      className={`${BUTTON_GHOST_SM_ON_DARK} gap-1.5`}
    >
      <ShareNetwork aria-hidden weight="bold" size={14} />
      Compartir
    </button>
  );
}
