import Link from "next/link";

import { BackLink, EmptyState, Panel, Pill } from "@/components/dashboard/ui";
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

type OrganizationRef = { name: string } | null;

const INPUT_CLASS =
  "rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-grass";
const LABEL_CLASS = "text-xs font-semibold tracking-wide text-zinc-500 uppercase";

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
      "id, name, slug, status, sex, level, location, starts_on, registration_fee, organizations(name)",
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

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-16">
      <div>
        <BackLink href="/" tone="light-bg">directofut</BackLink>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.02em] text-forest uppercase">
          Directorio de torneos
        </h1>
        <p className="mt-1 text-zinc-600">
          Torneos publicados por ligas y organizadores en directofut.
        </p>
      </div>

      <form
        method="get"
        className="flex flex-col gap-4 rounded-2xl bg-surface p-6 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className={LABEL_CLASS}>Buscar</span>
          <input
            type="text"
            name="q"
            defaultValue={params.q}
            placeholder="Nombre o ubicación"
            className={INPUT_CLASS}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className={LABEL_CLASS}>Sexo</span>
          <select name="sexo" defaultValue={params.sexo ?? ""} className={INPUT_CLASS}>
            <option value="">Cualquiera</option>
            {SEX_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SEX_LABELS[option]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className={LABEL_CLASS}>Estado</span>
          <select name="estado" defaultValue={params.estado ?? ""} className={INPUT_CLASS}>
            <option value="">Cualquiera</option>
            {PUBLIC_STATUSES.map((option) => (
              <option key={option} value={option}>
                {statusLabel(option)}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-1 text-sm">
          <legend className={LABEL_CLASS}>Nivel</legend>
          <div className="flex flex-wrap gap-3 pt-1 text-zinc-800">
            {LEVEL_OPTIONS.map((option) => (
              <label key={option} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  name="nivel"
                  value={option}
                  defaultChecked={selectedLevels.includes(option)}
                />
                {LEVEL_LABELS[option]}
              </label>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-full bg-amber px-6 py-2 text-sm font-bold text-amber-ink transition-opacity hover:opacity-90"
        >
          Buscar
        </button>
      </form>

      {tournaments?.length === 0 ? (
        <EmptyState>No se encontraron torneos con esos filtros.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {tournaments?.map((tournament) => {
            const organization = tournament.organizations as unknown as OrganizationRef;
            return (
              <li key={tournament.id}>
                <Link href={`/torneos/${tournament.slug}`}>
                  <Panel className="flex flex-col gap-1 transition-colors hover:border-grass sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-forest">{tournament.name}</p>
                      <p className="text-sm text-zinc-600">
                        {organization?.name}
                        {tournament.location ? ` · ${tournament.location}` : ""} ·{" "}
                        {SEX_LABELS[tournament.sex as keyof typeof SEX_LABELS]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {tournament.registration_fee ? (
                        <span className="font-mono text-sm text-zinc-600">
                          ${tournament.registration_fee}
                        </span>
                      ) : null}
                      <Pill tone={statusTone(tournament.status)}>
                        {statusLabel(tournament.status)}
                      </Pill>
                    </div>
                  </Panel>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
