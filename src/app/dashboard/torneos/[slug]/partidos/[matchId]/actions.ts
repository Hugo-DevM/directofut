"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import {
  matchCardSchema,
  matchGoalSchema,
  matchResultSchema,
} from "@/lib/validations/match-result";
import {
  refereeFeeSchema,
  refereePaymentSchema,
} from "@/lib/validations/referee-fee";

export type MatchResultFormState = { error: string } | null;

export async function submitMatchResult(
  matchId: string,
  slug: string,
  _prevState: MatchResultFormState,
  formData: FormData,
): Promise<MatchResultFormState> {
  const parsed = matchResultSchema.safeParse({
    homeScore: formData.get("homeScore"),
    awayScore: formData.get("awayScore"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.rpc("submit_match_result", {
    target_match_id: matchId,
    new_home_score: parsed.data.homeScore,
    new_away_score: parsed.data.awayScore,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  revalidatePath(`/dashboard/torneos/${slug}/jornadas`);
  revalidatePath(`/dashboard/torneos/${slug}/tabla`);
  return null;
}

export async function addMatchGoal(
  matchId: string,
  slug: string,
  _prevState: MatchResultFormState,
  formData: FormData,
): Promise<MatchResultFormState> {
  const parsed = matchGoalSchema.safeParse({
    teamRegistrationId: formData.get("teamRegistrationId"),
    playerId: formData.get("playerId"),
    minute: formData.get("minute"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { data: match } = await supabase
    .from("matches")
    .select("home_registration_id, away_registration_id")
    .eq("id", matchId)
    .maybeSingle();

  if (
    !match ||
    (match.home_registration_id !== parsed.data.teamRegistrationId &&
      match.away_registration_id !== parsed.data.teamRegistrationId)
  ) {
    return { error: "El equipo seleccionado no juega este partido." };
  }

  const { error } = await supabase.from("match_goals").insert({
    match_id: matchId,
    team_registration_id: parsed.data.teamRegistrationId,
    player_id: parsed.data.playerId ?? null,
    minute: parsed.data.minute ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  revalidatePath(`/dashboard/torneos/${slug}/tabla`);
  return null;
}

export async function removeMatchGoal(
  goalId: string,
  matchId: string,
  slug: string,
) {
  const supabase = await createClient();
  await supabase.from("match_goals").delete().eq("id", goalId);

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  revalidatePath(`/dashboard/torneos/${slug}/tabla`);
}

export async function addMatchCard(
  matchId: string,
  slug: string,
  _prevState: MatchResultFormState,
  formData: FormData,
): Promise<MatchResultFormState> {
  const parsed = matchCardSchema.safeParse({
    teamRegistrationId: formData.get("teamRegistrationId"),
    playerId: formData.get("playerId"),
    cardType: formData.get("cardType"),
    minute: formData.get("minute"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { data: match } = await supabase
    .from("matches")
    .select("home_registration_id, away_registration_id")
    .eq("id", matchId)
    .maybeSingle();

  if (
    !match ||
    (match.home_registration_id !== parsed.data.teamRegistrationId &&
      match.away_registration_id !== parsed.data.teamRegistrationId)
  ) {
    return { error: "El equipo seleccionado no juega este partido." };
  }

  const { error } = await supabase.from("match_cards").insert({
    match_id: matchId,
    team_registration_id: parsed.data.teamRegistrationId,
    player_id: parsed.data.playerId ?? null,
    card_type: parsed.data.cardType,
    minute: parsed.data.minute ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  return null;
}

export async function removeMatchCard(
  cardId: string,
  matchId: string,
  slug: string,
) {
  const supabase = await createClient();
  await supabase.from("match_cards").delete().eq("id", cardId);

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
}

export async function upsertRefereeFee(
  matchId: string,
  slug: string,
  _prevState: MatchResultFormState,
  formData: FormData,
): Promise<MatchResultFormState> {
  const parsed = refereeFeeSchema.safeParse({
    teamRegistrationId: formData.get("teamRegistrationId"),
    amount: formData.get("amount"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.rpc("upsert_referee_fee", {
    target_match_id: matchId,
    target_team_registration_id: parsed.data.teamRegistrationId,
    new_amount: parsed.data.amount,
    new_notes: parsed.data.notes ?? null,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  revalidatePath(`/dashboard/torneos/${slug}/arbitraje`);
  return null;
}

export async function setRefereeFeeExempt(
  feeId: string,
  matchId: string,
  slug: string,
  isExempt: boolean,
) {
  const supabase = await createClient();
  await supabase.rpc("set_referee_fee_exempt", {
    target_fee_id: feeId,
    is_exempt: isExempt,
  });

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  revalidatePath(`/dashboard/torneos/${slug}/arbitraje`);
}

export async function addRefereePayment(
  matchId: string,
  slug: string,
  _prevState: MatchResultFormState,
  formData: FormData,
): Promise<MatchResultFormState> {
  const parsed = refereePaymentSchema.safeParse({
    feeId: formData.get("feeId"),
    amount: formData.get("amount"),
    method: formData.get("method"),
    reference: formData.get("reference"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("referee_payments").insert({
    fee_id: parsed.data.feeId,
    amount: parsed.data.amount,
    method: parsed.data.method ?? null,
    reference: parsed.data.reference ?? null,
    notes: parsed.data.notes ?? null,
  });

  if (error) {
    return { error: "No se pudo registrar el pago." };
  }

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  revalidatePath(`/dashboard/torneos/${slug}/arbitraje`);
  return null;
}

export async function removeRefereePayment(
  paymentId: string,
  matchId: string,
  slug: string,
) {
  const supabase = await createClient();
  await supabase.from("referee_payments").delete().eq("id", paymentId);

  revalidatePath(`/dashboard/torneos/${slug}/partidos/${matchId}`);
  revalidatePath(`/dashboard/torneos/${slug}/arbitraje`);
}
