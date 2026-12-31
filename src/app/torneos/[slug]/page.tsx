import Link from "next/link";
import { notFound } from "next/navigation";

import { RequestRegistrationButton } from "@/app/mi-equipo/torneos/request-registration-button";
import { registrationStatusLabel } from "@/lib/registrations/labels";
import {
  FORMAT_LABELS,
  LEVEL_LABELS,
  SEX_LABELS,
  statusLabel,
} from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";
import { canRequestRegistration } from "@/lib/validations/registration";

export const instant = false;

type OrganizationRef = { name: string } | null;

export default async function TorneoPublicoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select(
      "id, name, description, location, starts_on, ends_on, status, format, sex, level, age_min, age_max, additional_rules, registration_fee, registration_instructions, organizations(name)",
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!tournament) {
    notFound();
  }

  const organization = tournament.organizations as unknown as OrganizationRef;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let team: { id: string } | null = null;
  let existingRegistrationStatus: string | null = null;

  if (user) {
    const { data: ownTeam } = await supabase
      .from("teams")
      .select("id")
      .eq("captain_id", user.id)
      .limit(1)
      .maybeSingle();
    team = ownTeam;

    if (team) {
      const { data: registration } = await supabase
        .from("team_tournament_registrations")
        .select("status")
        .eq("team_id", team.id)
        .eq("tournament_id", tournament.id)
        .maybeSingle();
      existingRegistrationStatus = registration?.status ?? null;
    }
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-16">
      <div>
        <Link href="/torneos" className="text-sm underline">
          ← Directorio de torneos
        </Link>
        <h1 className="mt-2 font-display text-3xl text-[var(--color-forest)]">
          {tournament.name}
        </h1>
        <p className="mt-1 text-[var(--foreground)]/70">
          {organization?.name} · {statusLabel(tournament.status)}
        </p>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase text-[var(--foreground)]/60">
            Formato
          </dt>
          <dd>{FORMAT_LABELS[tournament.format as keyof typeof FORMAT_LABELS]}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-[var(--foreground)]/60">
            Sexo / Nivel
          </dt>
          <dd>
            {SEX_LABELS[tournament.sex as keyof typeof SEX_LABELS]} ·{" "}
            {(tournament.level ?? [])
              .map((level: string) => LEVEL_LABELS[level as keyof typeof LEVEL_LABELS])
              .join(", ")}
          </dd>
        </div>
        {tournament.location ? (
          <div>
            <dt className="text-xs uppercase text-[var(--foreground)]/60">
              Ubicación
            </dt>
            <dd>{tournament.location}</dd>
          </div>
        ) : null}
        {tournament.starts_on ? (
          <div>
            <dt className="text-xs uppercase text-[var(--foreground)]/60">
              Fechas
            </dt>
            <dd>
              {tournament.starts_on}
              {tournament.ends_on ? ` – ${tournament.ends_on}` : ""}
            </dd>
          </div>
        ) : null}
        {tournament.registration_fee ? (
          <div>
            <dt className="text-xs uppercase text-[var(--foreground)]/60">
              Cuota de inscripción
            </dt>
            <dd>${tournament.registration_fee}</dd>
          </div>
        ) : null}
        {tournament.age_min || tournament.age_max ? (
          <div>
            <dt className="text-xs uppercase text-[var(--foreground)]/60">
              Edad
            </dt>
            <dd>
              {tournament.age_min ?? "?"} – {tournament.age_max ?? "?"} años
            </dd>
          </div>
        ) : null}
      </dl>

      {tournament.description ? (
        <p className="text-[var(--foreground)]/80">{tournament.description}</p>
      ) : null}

      {tournament.additional_rules ? (
        <div className="rounded-xl border border-black/10 bg-[var(--color-surface)] p-4 text-sm">
          <p className="font-medium">Reglas adicionales</p>
          <p className="mt-1 text-[var(--foreground)]/80">
            {tournament.additional_rules}
          </p>
        </div>
      ) : null}

      {tournament.registration_instructions ? (
        <div className="rounded-xl border border-black/10 bg-[var(--color-surface)] p-4 text-sm">
          <p className="font-medium">Instrucciones de pago</p>
          <p className="mt-1 text-[var(--foreground)]/80">
            {tournament.registration_instructions}
          </p>
        </div>
      ) : null}

      <div className="rounded-xl border border-black/10 bg-white p-4">
        {!user ? (
          <p className="text-sm">
            <Link href="/login" className="underline">
              Inicia sesión
            </Link>{" "}
            o{" "}
            <Link href="/registro/equipo" className="underline">
              registra tu equipo
            </Link>{" "}
            para solicitar inscripción.
          </p>
        ) : !team ? (
          <p className="text-sm text-[var(--foreground)]/70">
            Tu cuenta no tiene un equipo asociado.
          </p>
        ) : existingRegistrationStatus ? (
          <p className="text-sm">
            Tu equipo ya tiene una solicitud:{" "}
            <strong>{registrationStatusLabel(existingRegistrationStatus)}</strong>
          </p>
        ) : canRequestRegistration(tournament.status) ? (
          <RequestRegistrationButton teamId={team.id} tournamentId={tournament.id} />
        ) : (
          <p className="text-sm text-[var(--foreground)]/70">
            Este torneo no acepta inscripciones en este momento.
          </p>
        )}
      </div>
    </main>
  );
}
