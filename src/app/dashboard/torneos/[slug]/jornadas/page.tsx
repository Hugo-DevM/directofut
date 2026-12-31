import Link from "next/link";
import { notFound } from "next/navigation";

import { FIELD_TYPE_LABELS } from "@/lib/scheduling/labels";
import { createClient } from "@/lib/supabase/server";

import { CreateMatchdayForm } from "./create-matchday-form";
import { CreateMatchForm } from "./create-match-form";
import { EditMatchForm } from "./edit-match-form";
import { GenerateScheduleButton } from "./generate-schedule-button";
import { MatchStatusActions } from "./match-status-actions";
import { ShareMatchButton } from "./share-match-button";

export const instant = false;

type RegistrationRow = {
  id: string;
  teams: { name: string } | null;
};

type MatchRow = {
  id: string;
  matchday_id: string | null;
  home_registration_id: string;
  away_registration_id: string;
  field_id: string | null;
  scheduled_at: string | null;
  status: string;
  referee_id: string | null;
  home_score: number | null;
  away_score: number | null;
};

export default async function JornadasPage({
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
    .select("id, organization_id, name")
    .eq("slug", slug)
    .maybeSingle();

  if (!tournament) {
    notFound();
  }

  const tournamentName = tournament.name;

  const { data: ownMembership } = await supabase
    .from("organization_members")
    .select("role")
    .eq("user_id", user!.id)
    .eq("organization_id", tournament.organization_id)
    .maybeSingle();

  const canManage =
    ownMembership?.role === "owner" || ownMembership?.role === "manager";

  const [
    { data: registrations },
    { data: fields },
    { data: refereeMembers },
    { data: matchdays },
    { data: matches },
  ] = await Promise.all([
    supabase
      .from("team_tournament_registrations")
      .select("id, teams(name)")
      .eq("tournament_id", tournament.id)
      .not("status", "in", "(rechazada,cancelada)"),
    supabase
      .from("fields")
      .select("id, name, field_type")
      .eq("organization_id", tournament.organization_id),
    supabase
      .from("organization_members")
      .select("user_id, profiles(full_name)")
      .eq("organization_id", tournament.organization_id)
      .eq("role", "referee"),
    supabase
      .from("matchdays")
      .select("id, number, name")
      .eq("tournament_id", tournament.id)
      .order("number", { ascending: true }),
    supabase
      .from("matches")
      .select(
        "id, matchday_id, home_registration_id, away_registration_id, field_id, scheduled_at, status, referee_id, home_score, away_score",
      )
      .eq("tournament_id", tournament.id)
      .order("scheduled_at", { ascending: true }),
  ]);

  const teamOptions = ((registrations ?? []) as unknown as RegistrationRow[]).map(
    (registration) => ({
      id: registration.id,
      label: registration.teams?.name ?? "Equipo sin nombre",
    }),
  );
  const teamNameByRegistrationId = new Map(
    teamOptions.map((option) => [option.id, option.label]),
  );

  const fieldOptions = (fields ?? []).map((field) => ({
    id: field.id,
    label: field.field_type
      ? `${field.name} (${FIELD_TYPE_LABELS[field.field_type as keyof typeof FIELD_TYPE_LABELS]})`
      : field.name,
  }));
  const fieldNameById = new Map(
    fieldOptions.map((option) => [option.id, option.label]),
  );

  const refereeOptions = (refereeMembers ?? []).map((member) => {
    const profile = member.profiles as unknown as { full_name: string } | null;
    return { id: member.user_id, label: profile?.full_name ?? "Árbitro" };
  });
  const refereeNameById = new Map(
    refereeOptions.map((option) => [option.id, option.label]),
  );

  const matchesByMatchday = new Map<string | null, MatchRow[]>();
  for (const match of (matches ?? []) as MatchRow[]) {
    const key = match.matchday_id;
    if (!matchesByMatchday.has(key)) {
      matchesByMatchday.set(key, []);
    }
    matchesByMatchday.get(key)!.push(match);
  }

  function renderMatch(match: MatchRow) {
    const home = teamNameByRegistrationId.get(match.home_registration_id);
    const away = teamNameByRegistrationId.get(match.away_registration_id);
    const field = match.field_id ? fieldNameById.get(match.field_id) : null;
    const referee = match.referee_id
      ? refereeNameById.get(match.referee_id)
      : null;
    const canCaptureResult = canManage || match.referee_id === user!.id;

    return (
      <li
        key={match.id}
        className="flex flex-col gap-1 rounded-lg border border-black/10 bg-white px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="font-medium">
            {home}
            {match.home_score !== null && match.away_score !== null
              ? ` ${match.home_score} - ${match.away_score} `
              : " vs "}
            {away}
          </p>
          <p className="text-[var(--foreground)]/60">
            {match.scheduled_at
              ? new Date(match.scheduled_at).toLocaleString("es-MX")
              : "Sin horario"}
            {field ? ` · ${field}` : ""}
            {referee ? ` · Árbitro: ${referee}` : ""} · {match.status}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {canCaptureResult ? (
              <Link
                href={`/dashboard/torneos/${slug}/partidos/${match.id}`}
                className="text-xs underline"
              >
                Capturar resultado
              </Link>
            ) : null}
            {canManage ? (
              <ShareMatchButton
                slug={slug}
                matchId={match.id}
                tournamentName={tournamentName}
                homeTeam={home ?? "Equipo sin nombre"}
                awayTeam={away ?? "Equipo sin nombre"}
                scheduledAt={match.scheduled_at}
                fieldName={field ?? null}
              />
            ) : null}
          </div>
          {canManage ? (
            <EditMatchForm
              matchId={match.id}
              slug={slug}
              fieldId={match.field_id}
              scheduledAt={match.scheduled_at}
              refereeId={match.referee_id}
              fieldOptions={fieldOptions}
              refereeOptions={refereeOptions}
            />
          ) : null}
        </div>
        {canManage ? (
          <MatchStatusActions
            matchId={match.id}
            slug={slug}
            status={match.status}
          />
        ) : null}
      </li>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        Jornadas — {tournament.name}
      </h1>

      {canManage && (matches ?? []).length === 0 ? (
        <GenerateScheduleButton tournamentId={tournament.id} slug={slug} />
      ) : null}

      {matchdays?.map((matchday) => (
        <section key={matchday.id} className="flex flex-col gap-3">
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Jornada {matchday.number}
            {matchday.name ? ` — ${matchday.name}` : ""}
          </h2>
          <ul className="flex flex-col gap-2">
            {(matchesByMatchday.get(matchday.id) ?? []).map(renderMatch)}
            {(matchesByMatchday.get(matchday.id) ?? []).length === 0 ? (
              <li className="text-sm text-[var(--foreground)]/60">
                Sin partidos todavía.
              </li>
            ) : null}
          </ul>
          {canManage ? (
            <CreateMatchForm
              tournamentId={tournament.id}
              slug={slug}
              matchdayId={matchday.id}
              teamOptions={teamOptions}
              fieldOptions={fieldOptions}
              refereeOptions={refereeOptions}
            />
          ) : null}
        </section>
      ))}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl text-[var(--color-forest)]">
          Partidos sin jornada
        </h2>
        <ul className="flex flex-col gap-2">
          {(matchesByMatchday.get(null) ?? []).map(renderMatch)}
          {(matchesByMatchday.get(null) ?? []).length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Sin partidos sueltos todavía.
            </li>
          ) : null}
        </ul>
        {canManage ? (
          <CreateMatchForm
            tournamentId={tournament.id}
            slug={slug}
            matchdayId={null}
            teamOptions={teamOptions}
            fieldOptions={fieldOptions}
            refereeOptions={refereeOptions}
          />
        ) : null}
      </section>

      {canManage ? (
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-xl text-[var(--color-forest)]">
            Crear jornada
          </h2>
          <CreateMatchdayForm tournamentId={tournament.id} slug={slug} />
        </section>
      ) : null}
    </div>
  );
}
