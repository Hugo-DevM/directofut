import Link from "next/link";

import { TeamCrest } from "@/components/panel/crest";
import { TextField } from "@/components/panel/fields";
import { EmptyVoid } from "@/components/panel/layout";
import { PublicNav } from "@/components/panel/public-nav";
import { ChipCheckboxGroup, SegmentedRadioGroup, StaticSelect } from "@/components/panel/static-fields";
import { StatusPill } from "@/components/panel/status-pill";
import { shortLabel } from "@/lib/panel/date";
import { teamColors, teamInitials } from "@/lib/panel/crest";
import {
  LEVEL_LABELS,
  SEX_LABELS,
  statusLabel,
  statusTone,
} from "@/lib/tournaments/labels";
import { createClient } from "@/lib/supabase/server";
import { LEVEL_OPTIONS, SEX_OPTIONS } from "@/lib/validations/tournament";

export const instant = false;

const PUBLIC_STATUSES = [
  "inscripciones_abiertas",
  "en_curso",
  "finalizado",
  "cancelado",
] as const;

type TorneosSearchParams = {
  sexo?: string;
  nivel?: string | string[];
  estado?: string;
  q?: string;
};

type OrganizationRef = { name: string; logo_url: string | null } | null;

export default async function TorneosDirectorioPage({
  searchParams,
}: {
  searchParams: Promise<TorneosSearchParams>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const selectedLevels = Array.isArray(params.nivel)
    ? params.nivel
    : params.nivel
      ? [params.nivel]
      : [];

  let query = supabase
    .from("tournaments")
    .select(
      "id, name, slug, status, sex, level, location, starts_on, ends_on, registration_fee, organizations(name, logo_url)",
    )
    .neq("status", "borrador")
    .order("created_at", { ascending: false });

  if (params.sexo) {
    query = query.eq("sex", params.sexo);
  }
  if (params.estado) {
    query = query.eq("status", params.estado);
  }
  if (selectedLevels.length > 0) {
    query = query.overlaps("level", selectedLevels);
  }
  if (params.q) {
    query = query.or(`name.ilike.%${params.q}%,location.ilike.%${params.q}%`);
  }

  const { data: tournaments } = await query;
  const hasFilters = Boolean(params.q || params.sexo || params.estado || selectedLevels.length > 0);

  return (
    <div className="min-h-screen bg-surface">
      <PublicNav />
      <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-6.5 px-4 py-7 sm:px-7.5 sm:py-8">
        <div>
          <h1 className="font-display text-[clamp(42px,6vw,80px)] leading-[0.96] font-extrabold tracking-[-0.02em] uppercase">
            Encuentra dónde jugar
          </h1>
          <p className="mt-2 max-w-[60ch] text-zinc-600">
            Torneos de Vallarta y Bahía de Banderas, con cuota y fechas a la vista.
          </p>
        </div>

        <form method="get" className="flex flex-col gap-4.5 rounded-2xl bg-white p-6.5">
          <TextField
            name="q"
            defaultValue={params.q}
            placeholder="Nombre, liga o colonia"
            aria-label="Buscar torneo"
            className="min-h-[62px] text-lg"
          />

          <div className="grid gap-4.5 sm:grid-cols-[1.4fr_1fr]">
            <SegmentedRadioGroup
              name="sexo"
              label="Rama"
              defaultValue={params.sexo}
              options={[{ value: "", label: "Cualquiera" }, ...SEX_OPTIONS.map((o) => ({ value: o, label: SEX_LABELS[o] }))]}
            />
            <StaticSelect
              name="estado"
              label="Estado"
              defaultValue={params.estado}
              options={[
                { value: "", label: "Cualquiera" },
                ...PUBLIC_STATUSES.map((o) => ({ value: o, label: statusLabel(o) })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <ChipCheckboxGroup
              name="nivel"
              label="Nivel"
              defaultValues={selectedLevels}
              options={LEVEL_OPTIONS.map((o) => ({ value: o, label: LEVEL_LABELS[o] }))}
            />
            <button
              type="submit"
              className="inline-flex min-h-[50px] w-fit items-center justify-center rounded-full bg-amber px-6 font-extrabold text-amber-ink hover:bg-[#ffc04a]"
            >
              Buscar
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span aria-live="polite" className="font-extrabold">
            {tournaments?.length ?? 0} {tournaments?.length === 1 ? "torneo" : "torneos"}
          </span>
          {hasFilters ? (
            <Link href="/torneos" className="font-extrabold text-grass underline underline-offset-4">
              Quitar filtros
            </Link>
          ) : null}
        </div>

        {!tournaments || tournaments.length === 0 ? (
          <EmptyVoid
            title="Nada con esos filtros"
            description="Prueba con otro nivel o quita la rama."
            action={
              hasFilters ? (
                <Link
                  href="/torneos"
                  className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-zinc-950 px-6 font-extrabold text-white hover:bg-forest"
                >
                  Quitar filtros
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {tournaments.map((tournament) => {
              const organization = tournament.organizations as unknown as OrganizationRef;
              const orgName = organization?.name ?? "Organizador";
              const dateTag = tournament.starts_on
                ? `${shortLabel(tournament.starts_on)}${tournament.ends_on ? ` – ${shortLabel(tournament.ends_on)}` : ""}`
                : null;

              return (
                <Link
                  key={tournament.id}
                  href={`/torneos/${tournament.slug}`}
                  className="flex flex-wrap items-center gap-3.5 rounded-2xl bg-white p-6.5 transition-shadow hover:shadow-[inset_0_0_0_2px_#0b3a22] sm:flex-nowrap sm:gap-6"
                >
                  <TeamCrest
                    size="lg"
                    logoUrl={organization?.logo_url}
                    initials={teamInitials(orgName)}
                    {...teamColors(orgName)}
                  />
                  <span className="min-w-[70%] flex-1">
                    <span className="font-display block text-[30px] leading-none font-extrabold uppercase">
                      {tournament.name}
                    </span>
                    <span className="text-zinc-600">
                      {orgName}. {SEX_LABELS[tournament.sex as keyof typeof SEX_LABELS]}, nivel{" "}
                      {(tournament.level ?? [])
                        .map((l: string) => LEVEL_LABELS[l as keyof typeof LEVEL_LABELS]?.toLowerCase())
                        .join(", ")}
                      .
                    </span>
                    <span className="mt-3 flex flex-wrap items-center gap-2">
                      <StatusPill tone={statusTone(tournament.status)}>{statusLabel(tournament.status)}</StatusPill>
                      {dateTag ? (
                        <span className="inline-flex min-h-[30px] items-center rounded-lg bg-surface px-[11px] text-base font-bold whitespace-nowrap">
                          {dateTag}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="flex w-full items-baseline gap-2.5 sm:block sm:w-auto sm:text-right">
                    {tournament.registration_fee ? (
                      <span className="font-mono text-[32px] font-semibold">${tournament.registration_fee}</span>
                    ) : (
                      <span className="font-mono text-[32px] font-semibold text-zinc-400">—</span>
                    )}
                    <br className="hidden sm:block" />
                    <span className="text-base text-zinc-500">por equipo</span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
