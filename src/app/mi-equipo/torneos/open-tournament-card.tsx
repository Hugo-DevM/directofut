"use client";

import { useState } from "react";

import { Warning } from "@phosphor-icons/react/dist/ssr";

import { TeamCrest } from "@/components/panel/crest";
import { PanelCard } from "@/components/panel/layout";
import { teamColors, teamInitials } from "@/lib/panel/crest";

import { RequestRegistrationButton } from "./request-registration-button";

export function OpenTournamentCard({
  teamId,
  teamName,
  activePlayerCount,
  hasDuplicateNumber,
  tournament,
}: {
  teamId: string;
  teamName: string;
  activePlayerCount: number;
  hasDuplicateNumber: boolean;
  tournament: {
    id: string;
    name: string;
    organizationName: string;
    fee: number | null;
  };
}) {
  const [open, setOpen] = useState(false);
  const feeLabel = tournament.fee ? `$${tournament.fee}` : "Sin cuota";

  return (
    <PanelCard className="flex flex-col gap-0">
      <div className="flex flex-wrap items-center gap-4">
        <TeamCrest
          size="lg"
          initials={teamInitials(tournament.organizationName)}
          {...teamColors(tournament.organizationName)}
        />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[26px] leading-none font-extrabold uppercase">
            {tournament.name}
          </p>
          <p className="mt-1 text-zinc-600">{tournament.organizationName}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg font-semibold">{feeLabel}</p>
          <p className="text-base text-zinc-500">por equipo</p>
        </div>
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-zinc-950 px-6 font-extrabold text-white hover:bg-forest"
          >
            Inscribir equipo
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="mt-5.5 flex flex-col gap-4.5 border-t border-zinc-200 pt-5.5">
          <h3 className="text-[19px]">Vas a inscribir a {teamName}</h3>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-zinc-600">Jugadores</dt>
              <dd className="font-extrabold">
                {activePlayerCount} en la plantilla
              </dd>
            </div>
            <div>
              <dt className="text-zinc-600">Cuota</dt>
              <dd className="font-extrabold">{feeLabel}, se paga al organizador</dd>
            </div>
            <div>
              <dt className="text-zinc-600">Después</dt>
              <dd className="font-extrabold">El organizador revisa y te responde aquí</dd>
            </div>
          </dl>

          {hasDuplicateNumber ? (
            <div className="flex items-start gap-3.5 rounded-2xl bg-[#ffe9bf] px-[18px] py-4 text-amber-ink">
              <Warning aria-hidden size={24} weight="fill" className="mt-0.5 shrink-0" />
              <span className="flex-1">
                Tienes un número de camiseta repetido.{" "}
                <a className="font-extrabold underline underline-offset-4" href="/mi-equipo/jugadores">
                  Corregirlo primero
                </a>
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <RequestRegistrationButton teamId={teamId} tournamentId={tournament.id} label="Enviar solicitud" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[50px] items-center justify-center rounded-full px-6 font-extrabold shadow-[inset_0_0_0_2px_#d4d4d8] hover:shadow-[inset_0_0_0_2px_currentColor]"
              >
                Ahora no
              </button>
            </div>
          )}
        </div>
      ) : null}
    </PanelCard>
  );
}
