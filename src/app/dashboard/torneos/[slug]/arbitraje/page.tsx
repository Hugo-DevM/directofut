import { notFound, redirect } from "next/navigation";

import { EmptyState, Panel, Pill } from "@/components/dashboard/ui";
import { createClient } from "@/lib/supabase/server";

import { TournamentTabs } from "../tournament-tabs";

export const instant = false;

const STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente",
  parcial: "Parcial",
  pagado: "Pagado",
  exento: "Exento",
};

type MatchRef = {
  id: string;
  home_registration_id: string;
  away_registration_id: string;
};

export default async function RefereeFeesPage({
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
    .select("id, name, organization_id")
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

  if (!canManage) {
    redirect(`/dashboard/torneos/${slug}`);
  }

  const { data: matches } = await supabase
    .from("matches")
    .select("id, home_registration_id, away_registration_id")
    .eq("tournament_id", tournament.id);

  const matchById = new Map(
    ((matches ?? []) as MatchRef[]).map((m) => [m.id, m]),
  );

  const registrationIds = Array.from(
    new Set(
      (matches ?? []).flatMap((m) => [
        m.home_registration_id,
        m.away_registration_id,
      ]),
    ),
  );

  const { data: registrations } =
    registrationIds.length > 0
      ? await supabase
          .from("team_tournament_registrations")
          .select("id, teams(name)")
          .in("id", registrationIds)
      : { data: [] };

  const teamNameByRegistrationId = new Map(
    (registrations ?? []).map((r) => [
      r.id,
      (r.teams as unknown as { name: string } | null)?.name ?? "Equipo sin nombre",
    ]),
  );

  const matchIds = (matches ?? []).map((m) => m.id);

  type FeeRow = {
    id: string;
    match_id: string;
    team_registration_id: string;
    amount: number;
    status: string;
  };

  const { data: fees } =
    matchIds.length > 0
      ? await supabase
          .from("referee_fees")
          .select("id, match_id, team_registration_id, amount, status")
          .in("match_id", matchIds)
      : { data: [] as FeeRow[] };

  const feeIds = (fees ?? []).map((f) => f.id);
  const { data: payments } =
    feeIds.length > 0
      ? await supabase
          .from("referee_payments")
          .select("fee_id, amount")
          .in("fee_id", feeIds)
      : { data: [] as { fee_id: string; amount: number }[] };

  const paidByFeeId = new Map<string, number>();
  for (const payment of payments ?? []) {
    paidByFeeId.set(
      payment.fee_id,
      (paidByFeeId.get(payment.fee_id) ?? 0) + Number(payment.amount),
    );
  }

  const rows = (fees ?? []).map((fee) => {
    const match = matchById.get(fee.match_id);
    const opponentRegistrationId =
      match?.home_registration_id === fee.team_registration_id
        ? match?.away_registration_id
        : match?.home_registration_id;
    const paid = paidByFeeId.get(fee.id) ?? 0;

    return {
      ...fee,
      teamName:
        teamNameByRegistrationId.get(fee.team_registration_id) ??
        "Equipo sin nombre",
      opponentName: opponentRegistrationId
        ? (teamNameByRegistrationId.get(opponentRegistrationId) ?? "Rival")
        : "Rival",
      paid,
      pending: Math.max(Number(fee.amount) - paid, 0),
    };
  });

  const totalsByTeam = new Map<string, { name: string; pending: number }>();
  for (const row of rows) {
    if (row.status === "pagado" || row.status === "exento") continue;
    const current = totalsByTeam.get(row.team_registration_id) ?? {
      name: row.teamName,
      pending: 0,
    };
    current.pending += row.pending;
    totalsByTeam.set(row.team_registration_id, current);
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-xs font-semibold tracking-wide text-grass uppercase">
          {tournament.name}
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
          Arbitraje
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Adeudos de arbitraje por equipo. La plataforma solo registra el
          estado del pago — no procesa ni transfiere dinero.
        </p>
      </div>

      <TournamentTabs slug={slug} active="arbitraje" />

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Adeudos por equipo
        </h2>
        {totalsByTeam.size === 0 ? (
          <EmptyState>Ningún equipo tiene adeudo pendiente de arbitraje.</EmptyState>
        ) : (
          <Panel className="p-0">
            <ul className="divide-y divide-zinc-100 text-sm">
              {Array.from(totalsByTeam.values()).map((team) => (
                <li
                  key={team.name}
                  className="flex items-center justify-between px-5 py-2.5"
                >
                  <span className="font-semibold text-forest">{team.name}</span>
                  <span className="font-mono text-zinc-700">
                    ${team.pending.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Detalle por partido
        </h2>
        {rows.length === 0 ? (
          <EmptyState>Sin arbitraje configurado todavía en ningún partido.</EmptyState>
        ) : (
          <Panel className="overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                  <th className="py-3 pr-3 pl-5">Equipo</th>
                  <th className="py-3 pr-3">Partido</th>
                  <th className="py-3 pr-3">Importe</th>
                  <th className="py-3 pr-3">Pagado</th>
                  <th className="py-3 pr-5">Estado</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-zinc-100 last:border-0">
                    <td className="py-2.5 pr-3 pl-5 font-semibold text-forest">
                      {row.teamName}
                    </td>
                    <td className="py-2.5 pr-3 text-zinc-600">vs {row.opponentName}</td>
                    <td className="py-2.5 pr-3 font-mono">
                      ${Number(row.amount).toFixed(2)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono">${row.paid.toFixed(2)}</td>
                    <td className="py-2.5 pr-5">
                      <Pill>{STATUS_LABELS[row.status] ?? row.status}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </section>
    </div>
  );
}
