"use server";

import { revalidatePath } from "next/cache";

import {
  assertCanGenerateSchedule,
  generateKnockoutFirstRound,
  generateRoundRobinRounds,
} from "@/lib/calendar-generator";
import { createClient } from "@/lib/supabase/server";
import {
  MATCH_STATUS_OPTIONS,
  matchdaySchema,
  matchSchema,
  rescheduleMatchSchema,
} from "@/lib/validations/scheduling";

export type SchedulingFormState = { error: string } | null;

export async function createMatchday(
  tournamentId: string,
  slug: string,
  _prevState: SchedulingFormState,
  formData: FormData,
): Promise<SchedulingFormState> {
  const parsed = matchdaySchema.safeParse({
    number: formData.get("number"),
    name: formData.get("name"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("matchdays").insert({
    tournament_id: tournamentId,
    number: parsed.data.number,
    name: parsed.data.name ?? null,
  });

  if (error) {
    return {
      error:
        error.code === "23505"
          ? "Ya existe una jornada con ese número."
          : "No se pudo crear la jornada.",
    };
  }

  revalidatePath(`/dashboard/torneos/${slug}/jornadas`);
  return null;
}

export async function createMatch(
  tournamentId: string,
  slug: string,
  matchdayId: string | null,
  _prevState: SchedulingFormState,
  formData: FormData,
): Promise<SchedulingFormState> {
  const parsed = matchSchema.safeParse({
    homeRegistrationId: formData.get("homeRegistrationId"),
    awayRegistrationId: formData.get("awayRegistrationId"),
    fieldId: formData.get("fieldId"),
    scheduledAt: formData.get("scheduledAt"),
    refereeId: formData.get("refereeId"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("matches").insert({
    tournament_id: tournamentId,
    matchday_id: matchdayId,
    home_registration_id: parsed.data.homeRegistrationId,
    away_registration_id: parsed.data.awayRegistrationId,
    field_id: parsed.data.fieldId ?? null,
    scheduled_at: parsed.data.scheduledAt
      ? new Date(parsed.data.scheduledAt).toISOString()
      : null,
    referee_id: parsed.data.refereeId ?? null,
    notes: parsed.data.notes ?? null,
  });

  if (error) {
    // El trigger de conflictos de horario ya devuelve un mensaje claro.
    return { error: error.message };
  }

  revalidatePath(`/dashboard/torneos/${slug}/jornadas`);
  return null;
}

export async function updateMatch(
  matchId: string,
  slug: string,
  _prevState: SchedulingFormState,
  formData: FormData,
): Promise<SchedulingFormState> {
  const parsed = rescheduleMatchSchema.safeParse({
    fieldId: formData.get("fieldId"),
    scheduledAt: formData.get("scheduledAt"),
    refereeId: formData.get("refereeId"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("matches")
    .update({
      field_id: parsed.data.fieldId ?? null,
      scheduled_at: parsed.data.scheduledAt
        ? new Date(parsed.data.scheduledAt).toISOString()
        : null,
      referee_id: parsed.data.refereeId ?? null,
      notes: parsed.data.notes ?? null,
    })
    .eq("id", matchId);

  if (error) {
    // El trigger de conflictos de horario ya devuelve un mensaje claro.
    return { error: error.message };
  }

  revalidatePath(`/dashboard/torneos/${slug}/jornadas`);
  return null;
}

export async function updateMatchStatus(
  matchId: string,
  slug: string,
  status: (typeof MATCH_STATUS_OPTIONS)[number],
) {
  if (!MATCH_STATUS_OPTIONS.includes(status)) {
    return;
  }

  const supabase = await createClient();
  await supabase.from("matches").update({ status }).eq("id", matchId);

  revalidatePath(`/dashboard/torneos/${slug}/jornadas`);
}

export async function generateSchedule(
  tournamentId: string,
  slug: string,
): Promise<SchedulingFormState> {
  const supabase = await createClient();

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("format")
    .eq("id", tournamentId)
    .maybeSingle();

  if (!tournament) {
    return { error: "El torneo no existe." };
  }

  const { count: existingMatches } = await supabase
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("tournament_id", tournamentId);

  const { data: registrations } = await supabase
    .from("team_tournament_registrations")
    .select("id")
    .eq("tournament_id", tournamentId)
    .in("status", ["aprobada", "pagada"]);

  const registrationIds = (registrations ?? []).map((r) => r.id as string);

  const guardError = assertCanGenerateSchedule({
    existingMatchCount: existingMatches ?? 0,
    confirmedRegistrationCount: registrationIds.length,
  });

  if (guardError) {
    return { error: guardError };
  }

  if (tournament.format === "knockout") {
    const pairs = generateKnockoutFirstRound(registrationIds);

    const { data: matchday, error: matchdayError } = await supabase
      .from("matchdays")
      .insert({ tournament_id: tournamentId, number: 1, name: "Ronda 1" })
      .select("id")
      .single();

    if (matchdayError || !matchday) {
      return { error: matchdayError?.message ?? "No se pudo crear la ronda." };
    }

    const { error: matchesError } = await supabase.from("matches").insert(
      pairs.map((pair) => ({
        tournament_id: tournamentId,
        matchday_id: matchday.id,
        home_registration_id: pair.homeRegistrationId,
        away_registration_id: pair.awayRegistrationId,
      })),
    );

    if (matchesError) {
      return { error: matchesError.message };
    }
  } else {
    const doubleRound = tournament.format === "round_robin_2";
    const generated = generateRoundRobinRounds(registrationIds, doubleRound);
    const roundNumbers = Array.from(
      new Set(generated.map((match) => match.round)),
    ).sort((a, b) => a - b);

    const { data: matchdaysCreated, error: matchdaysError } = await supabase
      .from("matchdays")
      .insert(
        roundNumbers.map((number) => ({ tournament_id: tournamentId, number })),
      )
      .select("id, number");

    if (matchdaysError || !matchdaysCreated) {
      return { error: matchdaysError?.message ?? "No se pudieron crear las jornadas." };
    }

    const matchdayIdByRound = new Map(
      matchdaysCreated.map((m) => [m.number as number, m.id as string]),
    );

    const { error: matchesError } = await supabase.from("matches").insert(
      generated.map((match) => ({
        tournament_id: tournamentId,
        matchday_id: matchdayIdByRound.get(match.round),
        home_registration_id: match.homeRegistrationId,
        away_registration_id: match.awayRegistrationId,
      })),
    );

    if (matchesError) {
      return { error: matchesError.message };
    }
  }

  revalidatePath(`/dashboard/torneos/${slug}/jornadas`);
  return null;
}
