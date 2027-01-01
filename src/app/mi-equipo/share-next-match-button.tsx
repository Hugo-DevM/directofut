"use client";

import { buildWhatsAppShareUrl } from "@/lib/whatsapp";

export function ShareNextMatchButton({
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
    const when = scheduledAt ? new Date(scheduledAt).toLocaleString("es-MX") : "fecha y hora por definir";

    const lines = [
      `${homeTeam} vs ${awayTeam} — ${tournamentName}`,
      fieldName ? `${when} · ${fieldName}` : when,
      url,
    ];

    window.open(buildWhatsAppShareUrl(lines.join("\n")), "_blank", "noopener,noreferrer");
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full bg-amber px-6 font-extrabold text-amber-ink hover:bg-[#ffc04a]"
    >
      Pasar al grupo
    </button>
  );
}
