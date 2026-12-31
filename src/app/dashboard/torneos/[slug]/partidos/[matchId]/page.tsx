import Link from "next/link";
import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { AddCardForm } from "./add-card-form";
import { AddGoalForm } from "./add-goal-form";
import { AddRefereePaymentForm } from "./add-referee-payment-form";
import { ExemptFeeButton } from "./exempt-fee-button";
import { MatchResultForm } from "./match-result-form";
import { RefereeFeeForm } from "./referee-fee-form";
import { RemoveCardButton } from "./remove-card-button";
import { RemoveGoalButton } from "./remove-goal-button";
import { RemoveRefereePaymentButton } from "./remove-referee-payment-button";

export const instant = false;

type TeamRef = { id: string; teams: { name: string } | null };
type PlayerRef = { first_name: string; last_name: string } | null;

const HISTORY_FIELD_LABELS: Record<string, string> = {
  status: "Estado",
  home_score: "Marcador local",
  away_score: "Marcador visitante",
  scheduled_at: "Fecha y hora",
  field_id: "Cancha",
  referee_id: "Árbitro",
};

const FEE_STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente",
  parcial: "Parcial",
  pagado: "Pagado",
  exento: "Exento",
};

function formatHistoryValue(fieldName: string, value: string | null) {
  if (value === null) return "—";
  if (fieldName === "scheduled_at") {
    return new Date(value).toLocaleString("es-MX");
  }
  return value;
}

export default async function MatchResultPage({
  params,
}: {
  params: Promise<{ slug: string; matchId: string }>;
}) {
  const { slug, matchId } = await params;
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

  const { data: match } = await supabase
    .from("matches")
    .select(
      "id, home_registration_id, away_registration_id, home_score, away_score, status, referee_id",
    )
    .eq("id", matchId)
    .eq("tournament_id", tournament.id)
    .maybeSingle();

  if (!match) {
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
  const isAssignedReferee = match.referee_id === user!.id;

  if (!canManage && !isAssignedReferee) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[var(--foreground)]/70">
          No tienes permiso para capturar el resultado de este partido.
        </p>
      </div>
    );
  }

  const [{ data: registrations }, { data: goals }, { data: cards }, { data: history }] =
    await Promise.all([
      supabase
        .from("team_tournament_registrations")
        .select("id, teams(name)")
        .in("id", [match.home_registration_id, match.away_registration_id]),
      supabase
        .from("match_goals")
        .select("id, team_registration_id, player_id, minute, players(first_name, last_name)")
        .eq("match_id", matchId)
        .order("minute", { ascending: true }),
      supabase
        .from("match_cards")
        .select(
          "id, team_registration_id, player_id, card_type, minute, players(first_name, last_name)",
        )
        .eq("match_id", matchId)
        .order("minute", { ascending: true }),
      supabase
        .from("match_history")
        .select("id, changed_at, field_name, old_value, new_value, profiles(full_name)")
        .eq("match_id", matchId)
        .order("changed_at", { ascending: false }),
    ]);

  const { data: refereeFees } = await supabase
    .from("referee_fees")
    .select("id, team_registration_id, amount, status, notes")
    .eq("match_id", matchId);

  const feeByRegistrationId = new Map(
    (refereeFees ?? []).map((fee) => [fee.team_registration_id, fee]),
  );

  type RefereePaymentRow = {
    id: string;
    fee_id: string;
    amount: number;
    method: string | null;
    reference: string | null;
    confirmed_at: string;
  };

  const feeIds = (refereeFees ?? []).map((fee) => fee.id);
  const refereePayments: RefereePaymentRow[] =
    feeIds.length > 0
      ? ((
          await supabase
            .from("referee_payments")
            .select("id, fee_id, amount, method, reference, confirmed_at")
            .in("fee_id", feeIds)
            .order("confirmed_at", { ascending: true })
        ).data ?? [])
      : [];

  const paymentsByFeeId = new Map<string, RefereePaymentRow[]>();
  for (const payment of refereePayments) {
    const list = paymentsByFeeId.get(payment.fee_id) ?? [];
    list.push(payment);
    paymentsByFeeId.set(payment.fee_id, list);
  }

  const teamNameByRegistrationId = new Map(
    ((registrations ?? []) as unknown as TeamRef[]).map((r) => [
      r.id,
      r.teams?.name ?? "Equipo sin nombre",
    ]),
  );

  const teamOptions = [match.home_registration_id, match.away_registration_id].map(
    (id) => ({ id, label: teamNameByRegistrationId.get(id) ?? "Equipo sin nombre" }),
  );

  const { data: registrationTeams } = await supabase
    .from("team_tournament_registrations")
    .select("id, team_id")
    .in("id", [match.home_registration_id, match.away_registration_id]);

  const teamIdByRegistrationId = new Map(
    (registrationTeams ?? []).map((r) => [r.id, r.team_id as string]),
  );

  const { data: members } = await supabase
    .from("team_members")
    .select("team_id, player_id, players(first_name, last_name)")
    .in("team_id", Array.from(teamIdByRegistrationId.values()))
    .eq("status", "activo");

  type MemberRow = { team_id: string; player_id: string; players: PlayerRef };

  function playerOptionsForRegistration(registrationId: string) {
    const teamId = teamIdByRegistrationId.get(registrationId);
    return ((members ?? []) as unknown as MemberRow[])
      .filter((row) => row.team_id === teamId)
      .map((row) => {
        const player = row.players as unknown as PlayerRef;
        return {
          id: row.player_id,
          label: player ? `${player.first_name} ${player.last_name}` : "Jugador",
        };
      });
  }

  const playersByRegistration = new Map<
    string,
    { id: string; label: string }[]
  >([
    [match.home_registration_id, playerOptionsForRegistration(match.home_registration_id)],
    [match.away_registration_id, playerOptionsForRegistration(match.away_registration_id)],
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href={`/dashboard/torneos/${slug}/jornadas`}
          className="text-sm underline"
        >
          ← Jornadas
        </Link>
        <h1 className="mt-2 font-display text-2xl text-[var(--color-forest)]">
          {teamOptions[0].label} vs {teamOptions[1].label}
        </h1>
        <p className="text-sm text-[var(--foreground)]/60">{tournament.name}</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg text-[var(--color-forest)]">
          Marcador
        </h2>
        <MatchResultForm
          matchId={matchId}
          slug={slug}
          homeTeamLabel={teamOptions[0].label}
          awayTeamLabel={teamOptions[1].label}
          homeScore={match.home_score}
          awayScore={match.away_score}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg text-[var(--color-forest)]">
          Goles
        </h2>
        <ul className="flex flex-col gap-2">
          {(goals ?? []).map((goal) => {
            const player = goal.players as unknown as PlayerRef;
            return (
              <li
                key={goal.id}
                className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-2 text-sm"
              >
                <span>
                  {teamNameByRegistrationId.get(goal.team_registration_id)} —{" "}
                  {player ? `${player.first_name} ${player.last_name}` : "Autogol / sin identificar"}
                  {goal.minute !== null ? ` · min. ${goal.minute}` : ""}
                </span>
                <RemoveGoalButton goalId={goal.id} matchId={matchId} slug={slug} />
              </li>
            );
          })}
          {(goals ?? []).length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Sin goles registrados todavía.
            </li>
          ) : null}
        </ul>
        <AddGoalForm
          matchId={matchId}
          slug={slug}
          teamOptions={teamOptions}
          playersByRegistration={Object.fromEntries(playersByRegistration)}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg text-[var(--color-forest)]">
          Tarjetas
        </h2>
        <ul className="flex flex-col gap-2">
          {(cards ?? []).map((card) => {
            const player = card.players as unknown as PlayerRef;
            return (
              <li
                key={card.id}
                className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-2 text-sm"
              >
                <span>
                  {card.card_type === "roja" ? "🟥" : "🟨"}{" "}
                  {teamNameByRegistrationId.get(card.team_registration_id)} —{" "}
                  {player ? `${player.first_name} ${player.last_name}` : "Sin identificar"}
                  {card.minute !== null ? ` · min. ${card.minute}` : ""}
                </span>
                <RemoveCardButton cardId={card.id} matchId={matchId} slug={slug} />
              </li>
            );
          })}
          {(cards ?? []).length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Sin tarjetas registradas todavía.
            </li>
          ) : null}
        </ul>
        <AddCardForm
          matchId={matchId}
          slug={slug}
          teamOptions={teamOptions}
          playersByRegistration={Object.fromEntries(playersByRegistration)}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-lg text-[var(--color-forest)]">
          Arbitraje
        </h2>
        {teamOptions.map((team) => {
          const fee = feeByRegistrationId.get(team.id);
          const payments = fee ? paymentsByFeeId.get(fee.id) ?? [] : [];
          const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0);

          return (
            <div
              key={team.id}
              className="flex flex-col gap-3 rounded-lg border border-black/10 bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{team.label}</span>
                {fee ? (
                  <span className="text-xs text-[var(--foreground)]/70">
                    {FEE_STATUS_LABELS[fee.status] ?? fee.status} — $
                    {paid.toFixed(2)} / ${Number(fee.amount).toFixed(2)}
                  </span>
                ) : null}
              </div>

              {!fee ? (
                canManage ? (
                  <RefereeFeeForm
                    matchId={matchId}
                    slug={slug}
                    teamRegistrationId={team.id}
                  />
                ) : (
                  <p className="text-sm text-[var(--foreground)]/60">
                    Sin importe de arbitraje configurado todavía.
                  </p>
                )
              ) : (
                <>
                  <ul className="flex flex-col gap-1 text-sm">
                    {payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex items-center justify-between"
                      >
                        <span>
                          ${Number(payment.amount).toFixed(2)}
                          {payment.method ? ` · ${payment.method}` : ""}
                          {payment.reference ? ` · ${payment.reference}` : ""}
                          {" · "}
                          {new Date(payment.confirmed_at).toLocaleDateString("es-MX")}
                        </span>
                        {canManage ? (
                          <RemoveRefereePaymentButton
                            paymentId={payment.id}
                            matchId={matchId}
                            slug={slug}
                          />
                        ) : null}
                      </li>
                    ))}
                    {payments.length === 0 ? (
                      <li className="text-[var(--foreground)]/60">
                        Sin pagos registrados todavía.
                      </li>
                    ) : null}
                  </ul>

                  {canManage ? (
                    <>
                      <RefereeFeeForm
                        matchId={matchId}
                        slug={slug}
                        teamRegistrationId={team.id}
                        defaultAmount={Number(fee.amount)}
                        defaultNotes={fee.notes}
                      />
                      <AddRefereePaymentForm
                        matchId={matchId}
                        slug={slug}
                        feeId={fee.id}
                      />
                      <div>
                        <ExemptFeeButton
                          feeId={fee.id}
                          matchId={matchId}
                          slug={slug}
                          isExempt={fee.status === "exento"}
                        />
                      </div>
                    </>
                  ) : null}
                </>
              )}
            </div>
          );
        })}
      </section>

      <details>
        <summary className="cursor-pointer text-sm font-medium text-[var(--foreground)]/80">
          Historial de cambios
        </summary>
        <ul className="mt-2 flex flex-col gap-1 text-xs text-[var(--foreground)]/70">
          {(history ?? []).map((entry) => {
            const author = entry.profiles as unknown as { full_name: string } | null;
            return (
              <li key={entry.id}>
                {new Date(entry.changed_at).toLocaleString("es-MX")} —{" "}
                {HISTORY_FIELD_LABELS[entry.field_name] ?? entry.field_name}:{" "}
                {formatHistoryValue(entry.field_name, entry.old_value)} →{" "}
                {formatHistoryValue(entry.field_name, entry.new_value)} (
                {author?.full_name ?? "Sistema"})
              </li>
            );
          })}
          {(history ?? []).length === 0 ? <li>Sin cambios registrados todavía.</li> : null}
        </ul>
      </details>
    </div>
  );
}
