"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { tournamentFormSchema } from "@/lib/validations/tournament";

export type TournamentFormState = { error: string } | null;

function parseTournamentFormData(formData: FormData) {
  return tournamentFormSchema.safeParse({
    name: formData.get("name"),
    seasonId: formData.get("seasonId"),
    description: formData.get("description"),
    location: formData.get("location"),
    startsOn: formData.get("startsOn"),
    endsOn: formData.get("endsOn"),
    minTeams: formData.get("minTeams"),
    maxTeams: formData.get("maxTeams"),
    format: formData.get("format"),
    pointsWin: formData.get("pointsWin"),
    pointsDraw: formData.get("pointsDraw"),
    pointsLoss: formData.get("pointsLoss"),
    sex: formData.get("sex"),
    level: formData.getAll("level"),
    ageMin: formData.get("ageMin"),
    ageMax: formData.get("ageMax"),
    additionalRules: formData.get("additionalRules"),
    registrationFee: formData.get("registrationFee"),
    registrationInstructions: formData.get("registrationInstructions"),
    useHeadToHeadTiebreaker: formData.get("useHeadToHeadTiebreaker"),
  });
}

export async function createTournament(
  organizationId: string,
  _prevState: TournamentFormState,
  formData: FormData,
): Promise<TournamentFormState> {
  const parsed = parseTournamentFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const d = parsed.data;

  // La RLS de tournaments exige ser owner/manager de organizationId; si
  // quien llama no lo es, este insert falla, no solo se oculta el formulario.
  const { data, error } = await supabase
    .from("tournaments")
    .insert({
      organization_id: organizationId,
      season_id: d.seasonId ?? null,
      name: d.name,
      description: d.description ?? null,
      location: d.location ?? null,
      starts_on: d.startsOn ?? null,
      ends_on: d.endsOn ?? null,
      min_teams: d.minTeams ?? null,
      max_teams: d.maxTeams ?? null,
      format: d.format,
      points_win: d.pointsWin,
      points_draw: d.pointsDraw,
      points_loss: d.pointsLoss,
      sex: d.sex,
      level: d.level,
      age_min: d.ageMin ?? null,
      age_max: d.ageMax ?? null,
      additional_rules: d.additionalRules ?? null,
      registration_fee: d.registrationFee ?? null,
      registration_instructions: d.registrationInstructions ?? null,
      use_head_to_head_tiebreaker: d.useHeadToHeadTiebreaker,
    })
    .select("slug")
    .single();

  if (error || !data) {
    return { error: "No se pudo crear el torneo." };
  }

  revalidatePath("/dashboard/torneos");
  redirect(`/dashboard/torneos/${data.slug}`);
}

export async function updateTournament(
  tournamentId: string,
  slug: string,
  _prevState: TournamentFormState,
  formData: FormData,
): Promise<TournamentFormState> {
  const parsed = parseTournamentFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const d = parsed.data;

  const { error } = await supabase
    .from("tournaments")
    .update({
      season_id: d.seasonId ?? null,
      name: d.name,
      description: d.description ?? null,
      location: d.location ?? null,
      starts_on: d.startsOn ?? null,
      ends_on: d.endsOn ?? null,
      min_teams: d.minTeams ?? null,
      max_teams: d.maxTeams ?? null,
      format: d.format,
      points_win: d.pointsWin,
      points_draw: d.pointsDraw,
      points_loss: d.pointsLoss,
      sex: d.sex,
      level: d.level,
      age_min: d.ageMin ?? null,
      age_max: d.ageMax ?? null,
      additional_rules: d.additionalRules ?? null,
      registration_fee: d.registrationFee ?? null,
      registration_instructions: d.registrationInstructions ?? null,
      use_head_to_head_tiebreaker: d.useHeadToHeadTiebreaker,
    })
    .eq("id", tournamentId);

  if (error) {
    return { error: "No se pudo actualizar el torneo." };
  }

  revalidatePath(`/dashboard/torneos/${slug}`);
  return null;
}

const STATUS_VALUES = [
  "borrador",
  "inscripciones_abiertas",
  "en_curso",
  "finalizado",
  "cancelado",
] as const;

export async function updateTournamentStatus(
  tournamentId: string,
  slug: string,
  status: (typeof STATUS_VALUES)[number],
) {
  if (!STATUS_VALUES.includes(status)) {
    return;
  }

  const supabase = await createClient();
  await supabase
    .from("tournaments")
    .update({ status })
    .eq("id", tournamentId);

  revalidatePath(`/dashboard/torneos/${slug}`);
  revalidatePath("/dashboard/torneos");
}
