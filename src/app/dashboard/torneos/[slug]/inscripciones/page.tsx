import { notFound, redirect } from "next/navigation";

import { registrationStatusLabel } from "@/lib/registrations/labels";
import { createClient } from "@/lib/supabase/server";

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
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        Inscripciones — {tournament.name}
      </h1>

      <ul className="flex flex-col gap-3">
        {registrations?.map((registration) => {
          const team = registration.teams as unknown as TeamRef;

          return (
            <li
              key={registration.id}
              className="flex flex-col gap-3 rounded-lg border border-black/10 bg-white px-4 py-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{team?.name}</span>
                <span className="text-sm text-[var(--foreground)]/60">
                  {registrationStatusLabel(registration.status)}
                </span>
              </div>

              {registration.status === "pendiente" ? (
                <div className="flex gap-3">
                  <form
                    action={reviewRegistration.bind(
                      null,
                      registration.id,
                      slug,
                      "aprobada",
                      hasFee,
                    )}
                  >
                    <button
                      type="submit"
                      className="rounded-full border border-black/15 px-4 py-1.5 text-sm"
                    >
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
                    <button
                      type="submit"
                      className="rounded-full border border-black/15 px-4 py-1.5 text-sm"
                    >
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
        {registrations?.length === 0 ? (
          <li className="text-sm text-[var(--foreground)]/60">
            Todavía no hay solicitudes de inscripción.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
