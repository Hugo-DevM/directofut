import { notFound, redirect } from "next/navigation";

import { BUTTON_GHOST_SM, EmptyState, Pill } from "@/components/dashboard/ui";
import { registrationStatusLabel } from "@/lib/registrations/labels";
import { createClient } from "@/lib/supabase/server";

import { TournamentTabs } from "../tournament-tabs";
import { reviewRegistration } from "./actions";
import { ConfirmPaymentForm } from "./confirm-payment-form";

export const instant = false;

type TeamRef = { name: string } | null;

export default async function InscripcionesPage({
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
    .select("id, name, organization_id, registration_fee")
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

  const { data: registrations } = await supabase
    .from("team_tournament_registrations")
    .select("id, status, teams(name)")
    .eq("tournament_id", tournament.id)
    .order("requested_at", { ascending: false });

  const hasFee = Boolean(tournament.registration_fee);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-grass uppercase">
          {tournament.name}
        </p>
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
          Inscripciones
        </h1>
      </div>

      <TournamentTabs slug={slug} active="inscripciones" />

      {registrations?.length === 0 ? (
        <EmptyState>Todavía no hay solicitudes de inscripción.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {registrations?.map((registration) => {
            const team = registration.teams as unknown as TeamRef;

            return (
              <li
                key={registration.id}
                className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{team?.name}</span>
                  <Pill>{registrationStatusLabel(registration.status)}</Pill>
                </div>

                {registration.status === "pendiente" ? (
                  <div className="flex gap-2">
                    <form
                      action={reviewRegistration.bind(
                        null,
                        registration.id,
                        slug,
                        "aprobada",
                        hasFee,
                      )}
                    >
                      <button type="submit" className={BUTTON_GHOST_SM}>
                        Aprobar
                      </button>
                    </form>
                    <form
                      action={reviewRegistration.bind(
                        null,
                        registration.id,
                        slug,
                        "rechazada",
                        hasFee,
                      )}
                    >
                      <button type="submit" className={BUTTON_GHOST_SM}>
                        Rechazar
                      </button>
                    </form>
                  </div>
                ) : null}

                {registration.status === "pendiente_pago" ? (
                  <ConfirmPaymentForm
                    registrationId={registration.id}
                    slug={slug}
                    defaultAmount={tournament.registration_fee ?? undefined}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
