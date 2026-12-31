import Link from "next/link";
import { notFound } from "next/navigation";

import { FORMAT_LABELS, SEX_LABELS, statusLabel } from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";

import { updateTournament } from "../actions";
import { TournamentForm } from "../tournament-form";
import { ShareTournamentButton } from "./share-tournament-button";
import { StatusActions } from "./status-actions";

export const instant = false;

export default async function TorneoDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select(
      "id, organization_id, name, slug, description, location, starts_on, ends_on, status, min_teams, max_teams, format, points_win, points_draw, points_loss, sex, level, age_min, age_max, additional_rules, registration_fee, registration_instructions, season_id, use_head_to_head_tiebreaker",
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!tournament) {
    notFound();
  }

  const { data: ownMembership } = await supabase
    .from("organization_members")
    .select("role")
    .eq("user_id", user!.id)
    .eq("organization_id", tournament.organization_id)
    .maybeSingle();

  const canManage =
    ownMembership?.role === "owner" || ownMembership?.role === "manager";

  const { data: seasons } = await supabase
    .from("seasons")
    .select("id, name")
    .eq("organization_id", tournament.organization_id)
    .order("created_at", { ascending: false });

  const boundUpdate = updateTournament.bind(
    null,
    tournament.id,
    tournament.slug,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl text-[var(--color-forest)]">
            {tournament.name}
          </h1>
          <p className="text-sm text-[var(--foreground)]/60">
            {statusLabel(tournament.status)} ·{" "}
            {FORMAT_LABELS[tournament.format as keyof typeof FORMAT_LABELS]} ·{" "}
            {SEX_LABELS[tournament.sex as keyof typeof SEX_LABELS]}
          </p>
        </div>
        {canManage ? (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/dashboard/torneos/${tournament.slug}/inscripciones`}
              className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium"
            >
              Inscripciones
            </Link>
            <Link
              href={`/dashboard/torneos/${tournament.slug}/jornadas`}
              className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium"
            >
              Jornadas
            </Link>
            <Link
              href={`/dashboard/torneos/${tournament.slug}/tabla`}
              className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium"
            >
              Tabla
            </Link>
            <Link
              href={`/dashboard/torneos/${tournament.slug}/arbitraje`}
              className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium"
            >
              Arbitraje
            </Link>
            <ShareTournamentButton slug={tournament.slug} name={tournament.name} />
            <StatusActions
              tournamentId={tournament.id}
              slug={tournament.slug}
              status={tournament.status}
            />
          </div>
        ) : null}
      </div>

      {canManage ? (
        <TournamentForm
          action={boundUpdate}
          seasons={seasons ?? []}
          submitLabel="Guardar cambios"
          defaults={{
            name: tournament.name,
            seasonId: tournament.season_id ?? undefined,
            description: tournament.description ?? undefined,
            location: tournament.location ?? undefined,
            startsOn: tournament.starts_on ?? undefined,
            endsOn: tournament.ends_on ?? undefined,
            minTeams: tournament.min_teams ?? undefined,
            maxTeams: tournament.max_teams ?? undefined,
            format: tournament.format,
            pointsWin: tournament.points_win,
            pointsDraw: tournament.points_draw,
            pointsLoss: tournament.points_loss,
            sex: tournament.sex,
            level: tournament.level ?? [],
            ageMin: tournament.age_min ?? undefined,
            ageMax: tournament.age_max ?? undefined,
            additionalRules: tournament.additional_rules ?? undefined,
            registrationFee: tournament.registration_fee ?? undefined,
            registrationInstructions:
              tournament.registration_instructions ?? undefined,
            useHeadToHeadTiebreaker: tournament.use_head_to_head_tiebreaker,
          }}
        />
      ) : null}
    </div>
  );
}
