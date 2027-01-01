import { notFound, redirect } from "next/navigation";

import { EmptyVoid, PanelCard, PanelPageHeading } from "@/components/panel/layout";
import { StatusPill } from "@/components/panel/status-pill";
import { createClient } from "@/lib/supabase/server";

import { TournamentTabs } from "../tournament-tabs";

export const instant = false;

const STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente",
  parcial: "Parcial",
  pagado: "Pagado",
  exento: "Exento",
};

const STATUS_TONES: Record<string, "amber" | "forest" | "neutral" | "red"> = {
  pendiente: "amber",
  parcial: "amber",
  pagado: "forest",
  exento: "neutral",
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
      <PanelPageHeading
        eyebrow={tournament.name}
        title="Arbitraje"
        description="Adeudos de arbitraje por equipo. La plataforma solo registra el estado del pago — no procesa ni transfiere dinero."
      />

      <TournamentTabs slug={slug} active="arbitraje" />

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">Adeudos por equipo</h2>
        {totalsByTeam.size === 0 ? (
          <EmptyVoid title="Ningún equipo tiene adeudo pendiente de arbitraje" />
        ) : (
          <PanelCard className="p-0">
            <ul className="divide-y divide-zinc-200">
              {Array.from(totalsByTeam.values()).map((team) => (
                <li key={team.name} className="flex items-center justify-between px-6 py-3">
                  <span className="font-extrabold">{team.name}</span>
                  <span className="font-mono text-zinc-700">${team.pending.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </PanelCard>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.01em] uppercase">Detalle por partido</h2>
        {rows.length === 0 ? (
          <EmptyVoid title="Sin arbitraje configurado todavía en ningún partido" />
        ) : (
          <PanelCard className="overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b-2 border-zinc-300 text-base font-semibold text-zinc-600">
                  <th className="py-3 pr-3 pl-6">Equipo</th>
                  <th className="py-3 pr-3">Partido</th>
                  <th className="py-3 pr-3">Importe</th>
                  <th className="py-3 pr-3">Pagado</th>
                  <th className="py-3 pr-6">Estado</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-zinc-200">
                    <td className="py-3 pr-3 pl-6 font-extrabold">{row.teamName}</td>
                    <td className="py-3 pr-3 text-zinc-600">vs {row.opponentName}</td>
                    <td className="py-3 pr-3 font-mono">${Number(row.amount).toFixed(2)}</td>
                    <td className="py-3 pr-3 font-mono">${row.paid.toFixed(2)}</td>
                    <td className="py-3 pr-6">
                      <StatusPill tone={STATUS_TONES[row.status] ?? "neutral"}>
                        {STATUS_LABELS[row.status] ?? row.status}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </PanelCard>
        )}
      </section>
    </div>
  );
}
