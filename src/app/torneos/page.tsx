import Link from "next/link";

import {
  LEVEL_LABELS,
  SEX_LABELS,
  statusLabel,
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
        <h1 className="font-display text-3xl text-[var(--color-forest)]">
          Directorio de torneos
        </h1>
        <p className="mt-2 text-[var(--foreground)]/70">
          Torneos publicados por ligas y organizadores en DirectoFut.
        </p>
      </div>

      <form
        method="get"
        className="flex flex-col gap-4 rounded-2xl border border-black/10 bg-[var(--color-surface)] p-6 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--foreground)]/80">Buscar</span>
          <input
            type="text"
            name="q"
            defaultValue={params.q}
            placeholder="Nombre o ubicación"
            className="rounded-lg border border-black/15 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--foreground)]/80">Sexo</span>
          <select
            name="sexo"
            defaultValue={params.sexo ?? ""}
            className="rounded-lg border border-black/15 px-3 py-2"
          >
            <option value="">Cualquiera</option>
            {SEX_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SEX_LABELS[option]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--foreground)]/80">Estado</span>
          <select
            name="estado"
            defaultValue={params.estado ?? ""}
            className="rounded-lg border border-black/15 px-3 py-2"
          >
            <option value="">Cualquiera</option>
            {PUBLIC_STATUSES.map((option) => (
              <option key={option} value={option}>
                {statusLabel(option)}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-1 text-sm">
          <legend className="text-[var(--foreground)]/80">Nivel</legend>
          <div className="flex flex-wrap gap-3 pt-1">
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
          className="rounded-full bg-[var(--color-amber)] px-6 py-2 font-medium text-[var(--color-amber-ink)]"
        >
          Buscar
        </button>
      </form>

      <ul className="flex flex-col gap-3">
        {tournaments?.map((tournament) => {
          const organization = tournament.organizations as unknown as OrganizationRef;
          return (
            <li key={tournament.id}>
              <Link
                href={`/torneos/${tournament.slug}`}
                className="flex flex-col gap-1 rounded-xl border border-black/10 bg-white px-5 py-4 hover:border-[var(--color-grass)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{tournament.name}</p>
                  <p className="text-sm text-[var(--foreground)]/60">
                    {organization?.name}
                    {tournament.location ? ` · ${tournament.location}` : ""} ·{" "}
                    {SEX_LABELS[tournament.sex as keyof typeof SEX_LABELS]}
                  </p>
                </div>
                <span className="text-sm text-[var(--foreground)]/60">
                  {statusLabel(tournament.status)}
                  {tournament.registration_fee
                    ? ` · $${tournament.registration_fee}`
                    : ""}
                </span>
              </Link>
            </li>
          );
        })}
        {tournaments?.length === 0 ? (
          <li className="text-sm text-[var(--foreground)]/60">
            No se encontraron torneos con esos filtros.
          </li>
        ) : null}
      </ul>
    </main>
  );
}
