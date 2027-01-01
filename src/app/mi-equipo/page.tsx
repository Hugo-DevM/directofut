import Link from "next/link";

import { Jersey } from "@/components/panel/jersey";
import { PanelCard } from "@/components/panel/layout";
import { StatusPill } from "@/components/panel/status-pill";
import { TeamCrest } from "@/components/panel/crest";
import { teamColors, teamInitials } from "@/lib/panel/crest";
import {
  ACTIVE_REGISTRATION_STATUSES,
  registrationMessage,
  registrationStatusTone,
} from "@/lib/registrations/labels";
import { computeStandings } from "@/lib/standings";
import { canRequestRegistration } from "@/lib/validations/registration";
import { createClient } from "@/lib/supabase/server";

import { ShareNextMatchButton } from "./share-next-match-button";

export const instant = false;

const SCHEDULED_STATUSES = ["programado", "confirmado"];

type MatchRow = {
  id: string;
  home_registration_id: string;
  away_registration_id: string;
  scheduled_at: string | null;
  status: string;
  home_score: number | null;
  away_score: number | null;
  fields: { name: string } | null;
};

function opponentOf(match: MatchRow, ownRegistrationId: string) {
  return match.home_registration_id === ownRegistrationId
    ? match.away_registration_id
    : match.home_registration_id;
}

function resultLetter(match: MatchRow, ownRegistrationId: string): "G" | "E" | "P" | null {
  if (match.home_score === null || match.away_score === null) return null;
  const own = match.home_registration_id === ownRegistrationId ? match.home_score : match.away_score;
  const other = match.home_registration_id === ownRegistrationId ? match.away_score : match.home_score;
  if (own > other) return "G";
  if (own === other) return "E";
  return "P";
}

const RESULT_STYLES: Record<"G" | "E" | "P", { background: string; color: string }> = {
  G: { background: "#0f7a3d", color: "#ffffff" },
  E: { background: "#d4d4d8", color: "#27272a" },
  P: { background: "#fbe0dc", color: "#8f1b12" },
};

export default async function MiEquipoPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: team } = await supabase
    .from("teams")
    .select("id, name")
    .eq("captain_id", user!.id)
    .limit(1)
    .maybeSingle();

  if (!team) {
    return null;
  }

  const [{ data: memberRows }, { data: registrations }] = await Promise.all([
    supabase
      .from("team_members")
      .select("jersey_number, position, players(first_name, last_name)")
      .eq("team_id", team.id)
      .eq("status", "activo"),
    supabase
      .from("team_tournament_registrations")
      .select(
        "id, status, notes, tournament_id, requested_at, tournaments(name, slug, status, organizations(name))",
      )
      .eq("team_id", team.id)
      .order("requested_at", { ascending: false }),
  ]);

  type PlayerRef = { first_name: string; last_name: string } | null;
  const activePlayers = (memberRows ?? []).map((m) => ({
    lastName: (m.players as unknown as PlayerRef)?.last_name ?? "",
    jerseyNumber: m.jersey_number,
    position: m.position,
  }));

  const numberCounts = new Map<number, number>();
  for (const p of activePlayers) {
    if (p.jerseyNumber === null) continue;
    numberCounts.set(p.jerseyNumber, (numberCounts.get(p.jerseyNumber) ?? 0) + 1);
  }
  const duplicateNumber = Array.from(numberCounts.entries()).find(([, count]) => count > 1)?.[0] ?? null;
  const duplicatePlayers = duplicateNumber
    ? activePlayers.filter((p) => p.jerseyNumber === duplicateNumber)
    : [];

  type RegistrationRow = {
    id: string;
    status: string;
    notes: string | null;
    tournament_id: string;
    tournaments: {
      name: string;
      slug: string;
      status: string;
      organizations: { name: string } | null;
    } | null;
  };
  const registrationRows = (registrations ?? []) as unknown as RegistrationRow[];

  const featured = registrationRows.find(
    (r) =>
      ["aprobada", "pendiente_pago", "pagada"].includes(r.status) &&
      r.tournaments?.status === "en_curso",
  );

  if (featured && featured.tournaments) {
    return (
      <EnCursoView
        registrationId={featured.id}
        tournamentName={featured.tournaments.name}
        tournamentSlug={featured.tournaments.slug}
      />
    );
  }

  const mostRecent = registrationRows[0];
  const rejectedCallout =
    mostRecent && mostRecent.status === "rechazada" ? mostRecent : null;

  const steps: {
    key: string;
    state: "ok" | "bad" | "pending";
    title: string;
    description: string;
    action?: { label: string; href: string };
  }[] = [];

  if (activePlayers.length > 0) {
    steps.push({
      key: "roster",
      state: "ok",
      title: "Armar la plantilla",
      description: `Llevas ${activePlayers.length}. Agrega a los demás cuando quieras.`,
    });
  } else {
    steps.push({
      key: "roster",
      state: "pending",
      title: "Agregar tu primer jugador",
      description: "Necesitas al menos uno antes de inscribirte a un torneo.",
      action: { label: "Agregar", href: "/mi-equipo/jugadores" },
    });
  }

  if (duplicateNumber !== null) {
    steps.push({
      key: "duplicado",
      state: "bad",
      title: `Arreglar el número ${duplicateNumber}`,
      description: `Lo traen ${duplicatePlayers.map((p) => p.lastName).join(" y ")}.`,
      action: { label: "Corregir", href: "/mi-equipo/jugadores" },
    });
  }

  const hasActiveRegistration = registrationRows.some((r) =>
    ACTIVE_REGISTRATION_STATUSES.includes(r.status),
  );
  steps.push({
    key: "torneo",
    state: hasActiveRegistration ? "ok" : "pending",
    title: "Entrar a un torneo",
    description: hasActiveRegistration
      ? "Esperando respuesta del organizador."
      : "Ninguna inscripción activa.",
    action: hasActiveRegistration ? undefined : { label: "Ver torneos", href: "/mi-equipo/torneos" },
  });

  return (
    <div className="flex flex-col gap-6.5">
      <section className="overflow-hidden rounded-2xl bg-forest px-8.5 pt-8.5 pb-0 text-white">
        <div className="flex items-center gap-6.5">
          <TeamCrest size="lg" initials={teamInitials(team.name)} background="#0f7a3d" color="#ffffff" />
          <div>
            <h1 className="font-display text-[clamp(38px,5vw,64px)] leading-none font-extrabold uppercase">
              {team.name}
            </h1>
            <p className="mt-2.5 text-[19px] text-[#d9eadf]">
              {activePlayers.length} {activePlayers.length === 1 ? "jugador" : "jugadores"}. Todavía
              sin torneo.
            </p>
          </div>
        </div>

        <div className="mt-8.5 grid grid-cols-2 gap-3.5 border-t-[10px] border-[#15492e] pt-8.5 pb-6.5 sm:grid-cols-5">
          {activePlayers.map((p, index) => (
            <div key={index} className="relative pt-6.5 before:absolute before:top-0 before:left-1/2 before:h-[38px] before:w-1.5 before:-translate-x-1/2 before:rounded before:bg-[#8fc0a5]">
              <Jersey lastName={p.lastName} number={p.jerseyNumber ?? "?"} position={p.position} />
            </div>
          ))}
          <Link
            href="/mi-equipo/jugadores"
            className="mt-11 flex min-h-[110px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#5f9479] font-extrabold text-amber hover:border-white hover:text-white"
          >
            <span aria-hidden className="text-3xl leading-none">
              +
            </span>
            Agregar
          </Link>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <PanelCard>
          <h2 className="text-[28px]">Lo que sigue</h2>
          <ul className="mt-2.5">
            {steps.map((step) => (
              <li key={step.key} className="flex items-center gap-4 border-t border-zinc-200 py-4 first:border-t-0">
                <span
                  aria-hidden
                  className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full ${
                    step.state === "ok"
                      ? "bg-forest text-white"
                      : step.state === "bad"
                        ? "bg-[#b42318] text-white"
                        : "shadow-[inset_0_0_0_2px_#d4d4d8]"
                  }`}
                >
                  {step.state !== "pending" ? "✓" : ""}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">{step.title}</span>
                  <span className="text-zinc-600">{step.description}</span>
                </span>
                {step.action ? (
                  <Link
                    href={step.action.href}
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber px-4.5 font-extrabold whitespace-nowrap text-amber-ink hover:bg-[#ffc04a]"
                  >
                    {step.action.label}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </PanelCard>

        {rejectedCallout ? (
          <PanelCard className="flex flex-col gap-3">
            <h2 className="text-[28px]">{rejectedCallout.tournaments?.name}</h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusPill tone={registrationStatusTone("rechazada")}>Rechazada</StatusPill>
              <span className="text-zinc-600">
                Organiza {rejectedCallout.tournaments?.organizations?.name ?? "el organizador"}
              </span>
            </div>
            <p className="text-zinc-600">
              {registrationMessage(
                "rechazada",
                rejectedCallout.tournaments?.organizations?.name ?? "El organizador",
                rejectedCallout.notes,
                rejectedCallout.tournaments ? canRequestRegistration(rejectedCallout.tournaments.status) : false,
              )}
            </p>
            <Link
              href="/mi-equipo/torneos"
              className="inline-flex min-h-[44px] w-fit items-center justify-center rounded-full px-[18px] text-base font-extrabold shadow-[inset_0_0_0_2px_#d4d4d8] hover:shadow-[inset_0_0_0_2px_currentColor]"
            >
              Ver mi solicitud
            </Link>
          </PanelCard>
        ) : null}
      </div>
    </div>
  );
}

async function EnCursoView({
  registrationId,
  tournamentName,
  tournamentSlug,
}: {
  registrationId: string;
  tournamentName: string;
  tournamentSlug: string;
}) {
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, points_win, points_draw, points_loss, use_head_to_head_tiebreaker")
    .eq("slug", tournamentSlug)
    .maybeSingle();

  if (!tournament) {
    return null;
  }

  const [{ data: allRegistrations }, { data: matches }, { data: fees }] = await Promise.all([
    supabase
      .from("team_tournament_registrations")
      .select("id, teams(name)")
      .eq("tournament_id", tournament.id),
    supabase
      .from("matches")
      .select(
        "id, home_registration_id, away_registration_id, scheduled_at, status, home_score, away_score, fields(name)",
      )
      .eq("tournament_id", tournament.id),
    supabase
      .from("referee_fees")
      .select("id, amount, status")
      .eq("team_registration_id", registrationId),
  ]);

  type TeamRef = { id: string; teams: { name: string } | null };
  const teamNames = new Map(
    ((allRegistrations ?? []) as unknown as TeamRef[]).map((r) => [r.id, r.teams?.name ?? "Equipo sin nombre"]),
  );

  const matchRows = (matches ?? []) as unknown as MatchRow[];
  const ownMatches = matchRows.filter(
    (m) => m.home_registration_id === registrationId || m.away_registration_id === registrationId,
  );

  const now = new Date().getTime();
  const upcoming = ownMatches
    .filter((m) => SCHEDULED_STATUSES.includes(m.status) && m.scheduled_at !== null && new Date(m.scheduled_at!).getTime() >= now)
    .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime());
  const nextMatch = upcoming[0] ?? null;

  const played = ownMatches
    .filter((m) => m.status === "jugado" && m.scheduled_at !== null)
    .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime());

  const standings = computeStandings(
    matchRows.map((m) => ({
      homeRegistrationId: m.home_registration_id,
      awayRegistrationId: m.away_registration_id,
      status: m.status,
      homeScore: m.home_score,
      awayScore: m.away_score,
    })),
    teamNames,
    {
      pointsWin: tournament.points_win,
      pointsDraw: tournament.points_draw,
      pointsLoss: tournament.points_loss,
    },
    { useHeadToHead: tournament.use_head_to_head_tiebreaker },
  );
  const position = standings.findIndex((row) => row.registrationId === registrationId) + 1;
  const ownRow = standings.find((row) => row.registrationId === registrationId) ?? null;

  const form = played.slice(-5).map((m) => resultLetter(m, registrationId)).filter((r): r is "G" | "E" | "P" => r !== null);

  let owed = 0;
  const partialFeeIds = (fees ?? []).filter((f) => f.status === "parcial").map((f) => f.id);
  const { data: partialPayments } =
    partialFeeIds.length > 0
      ? await supabase.from("referee_payments").select("fee_id, amount").in("fee_id", partialFeeIds)
      : { data: [] as { fee_id: string; amount: number }[] };
  const paidByFee = new Map<string, number>();
  for (const payment of partialPayments ?? []) {
    paidByFee.set(payment.fee_id, (paidByFee.get(payment.fee_id) ?? 0) + Number(payment.amount));
  }
  for (const fee of fees ?? []) {
    if (fee.status === "pendiente") owed += Number(fee.amount);
    else if (fee.status === "parcial") owed += Number(fee.amount) - (paidByFee.get(fee.id) ?? 0);
  }

  return (
    <div className="flex flex-col gap-6.5">
      {nextMatch ? (
        <section className="flex flex-col gap-5 rounded-2xl bg-forest px-7.5 py-7 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusPill tone="amber">Próximo partido</StatusPill>
            <span className="text-[#b9d6c5]">{tournamentName}</span>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-5">
            <MatchTeam registrationId={nextMatch.home_registration_id} teamNames={teamNames} />
            <div className="flex flex-col items-center gap-0.5 text-center">
              <span className="font-mono text-[clamp(32px,5vw,56px)] leading-none font-semibold text-amber">
                {nextMatch.scheduled_at
                  ? new Date(nextMatch.scheduled_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })
                  : "--:--"}
              </span>
              <span className="font-extrabold">
                {nextMatch.scheduled_at ? new Date(nextMatch.scheduled_at).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" }) : "Por confirmar"}
              </span>
              <span className="text-[#b9d6c5]">{nextMatch.fields?.name ?? "Cancha por definir"}</span>
            </div>
            <MatchTeam registrationId={nextMatch.away_registration_id} teamNames={teamNames} />
          </div>
          <div className="flex justify-center">
            <ShareNextMatchButton
              slug={tournamentSlug}
              matchId={nextMatch.id}
              tournamentName={tournamentName}
              homeTeam={teamNames.get(nextMatch.home_registration_id) ?? "Equipo"}
              awayTeam={teamNames.get(nextMatch.away_registration_id) ?? "Equipo"}
              scheduledAt={nextMatch.scheduled_at}
              fieldName={nextMatch.fields?.name ?? null}
            />
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <PanelCard className="flex flex-col gap-1">
          <span className="text-zinc-600">Lugar</span>
          <span className="font-mono text-[52px] leading-[1.27] font-semibold">
            {position > 0 ? `${position}.º` : "—"}
          </span>
          <span className="font-extrabold">{ownRow?.points ?? 0} puntos</span>
        </PanelCard>
        <PanelCard className="flex flex-col gap-1">
          <span className="text-zinc-600">Últimos</span>
          <div className="flex h-[66px] items-center gap-1.5">
            {form.length === 0 ? (
              <span className="text-zinc-500">Sin partidos jugados.</span>
            ) : (
              form.map((letter, index) => (
                <span
                  key={index}
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] font-extrabold"
                  style={RESULT_STYLES[letter]}
                >
                  {letter}
                </span>
              ))
            )}
          </div>
          <span className="font-extrabold">
            {ownRow ? `${ownRow.won} ganados, ${ownRow.drawn} empatados, ${ownRow.lost} perdidos` : ""}
          </span>
        </PanelCard>
        <PanelCard className="flex flex-col gap-1">
          <span className="text-zinc-600">Arbitraje</span>
          <span className={`font-mono text-[52px] leading-[1.27] font-semibold ${owed > 0 ? "text-[#b42318]" : "text-forest"}`}>
            ${owed}
          </span>
          <span className="font-extrabold">{owed > 0 ? "Pendiente de pago" : "No debes nada"}</span>
        </PanelCard>
      </div>

      <div className="grid items-start gap-4 sm:grid-cols-2">
        <PanelCard>
          <h2 className="text-[28px]">Ya jugados</h2>
          <ul className="mt-2">
            {played.length === 0 ? (
              <li className="py-3 text-zinc-600">Todavía no juegan.</li>
            ) : (
              played
                .slice()
                .reverse()
                .map((m) => {
                  const opponentId = opponentOf(m, registrationId);
                  const opponentName = teamNames.get(opponentId) ?? "Equipo";
                  const letter = resultLetter(m, registrationId);
                  const own = m.home_registration_id === registrationId ? m.home_score : m.away_score;
                  const other = m.home_registration_id === registrationId ? m.away_score : m.home_score;
                  return (
                    <li key={m.id} className="flex items-center gap-4 border-t border-zinc-200 py-2.5 first:border-t-0">
                      <span className="w-14 shrink-0 text-base whitespace-nowrap text-zinc-600">
                        {m.scheduled_at ? new Date(m.scheduled_at).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) : ""}
                      </span>
                      <TeamCrest size="sm" initials={teamInitials(opponentName)} {...teamColors(opponentName)} />
                      <span className="min-w-0 flex-1 truncate font-extrabold">{opponentName}</span>
                      <span className="font-mono text-[22px] font-semibold">
                        {own}-{other}
                      </span>
                      {letter ? (
                        <span
                          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] font-extrabold"
                          style={RESULT_STYLES[letter]}
                        >
                          {letter}
                        </span>
                      ) : null}
                    </li>
                  );
                })
            )}
          </ul>
        </PanelCard>

        <PanelCard>
          <h2 className="text-[28px]">Siguen</h2>
          <ul className="mt-2">
            {upcoming.length <= 1 ? (
              <li className="py-3 text-zinc-600">No hay más partidos programados todavía.</li>
            ) : (
              upcoming.slice(1, 5).map((m) => {
                const opponentId = opponentOf(m, registrationId);
                const opponentName = teamNames.get(opponentId) ?? "Equipo";
                return (
                  <li key={m.id} className="flex items-center gap-4 border-t border-zinc-200 py-2.5 first:border-t-0">
                    <span className="w-14 shrink-0 text-base whitespace-nowrap text-zinc-600">
                      {m.scheduled_at ? new Date(m.scheduled_at).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) : ""}
                    </span>
                    <TeamCrest size="sm" initials={teamInitials(opponentName)} {...teamColors(opponentName)} />
                    <span className="min-w-0 flex-1 truncate font-extrabold">{opponentName}</span>
                    <span className="text-right">
                      <span className="block font-mono font-extrabold">
                        {m.scheduled_at ? new Date(m.scheduled_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "--:--"}
                      </span>
                      <span className="text-base text-zinc-500">{m.fields?.name ?? ""}</span>
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        </PanelCard>
      </div>
    </div>
  );
}

function MatchTeam({
  registrationId,
  teamNames,
}: {
  registrationId: string;
  teamNames: Map<string, string>;
}) {
  const name = teamNames.get(registrationId) ?? "Equipo";
  return (
    <div className="flex flex-col items-center gap-2.5 text-center">
      <TeamCrest size="lg" initials={teamInitials(name)} {...teamColors(name)} />
      <span className="font-display text-[clamp(20px,3vw,30px)] leading-none font-extrabold uppercase">
        {name}
      </span>
    </div>
  );
}
