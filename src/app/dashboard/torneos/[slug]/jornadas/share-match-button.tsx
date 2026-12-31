"use client";

import { buildWhatsAppShareUrl } from "@/lib/whatsapp";

export function ShareMatchButton({
  slug,
  matchId,
  tournamentName,
  homeTeam,
  awayTeam,
  scheduledAt,
  fieldName,
}: {
  slug: string;
  matchId: string;
  tournamentName: string;
  homeTeam: string;
  awayTeam: string;
  scheduledAt: string | null;
  fieldName: string | null;
}) {
  function handleShare() {
    const url = `${window.location.origin}/torneos/${slug}#${matchId}`;
    const when = scheduledAt
      ? new Date(scheduledAt).toLocaleString("es-MX")
      : "fecha y hora por definir";

    const lines = [
      `${homeTeam} vs ${awayTeam} — ${tournamentName}`,
      fieldName ? `${when} · ${fieldName}` : when,
      url,
    ];

    window.open(
      buildWhatsAppShareUrl(lines.join("\n")),
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="text-xs font-semibold text-grass underline underline-offset-4"
    >
      Compartir por WhatsApp
    </button>
  );
}
