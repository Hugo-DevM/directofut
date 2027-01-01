"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import {
  confirmPaymentSchema,
  rejectRegistrationSchema,
} from "@/lib/validations/registration";

export async function reviewRegistration(
  registrationId: string,
  slug: string,
  decision: "aprobada",
  hasFee: boolean,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const nextStatus = hasFee ? "pendiente_pago" : "aprobada";

  // La RLS de team_tournament_registrations exige ser owner/manager de la
  // organización dueña del torneo; si no, este update no afecta ninguna fila.
  await supabase
    .from("team_tournament_registrations")
    .update({ status: nextStatus, reviewed_by: user?.id, reviewed_at: new Date().toISOString() })
    .eq("id", registrationId);

  revalidatePath(`/dashboard/torneos/${slug}/inscripciones`);
}

export type RejectFormState = { error: string } | null;

export async function rejectRegistration(
  registrationId: string,
  slug: string,
  _prevState: RejectFormState,
  formData: FormData,
): Promise<RejectFormState> {
  const parsed = rejectRegistrationSchema.safeParse({
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Misma RLS que reviewRegistration — solo owner/manager de la
  // organización dueña del torneo puede rechazar.
  const { error } = await supabase
    .from("team_tournament_registrations")
    .update({
      status: "rechazada",
      notes: parsed.data.reason ?? null,
      reviewed_by: user?.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", registrationId);

  if (error) {
    return { error: "No se pudo rechazar la solicitud." };
  }

  revalidatePath(`/dashboard/torneos/${slug}/inscripciones`);
  return null;
}

export type ConfirmPaymentState = { error: string } | null;

export async function confirmRegistrationPayment(
  registrationId: string,
  slug: string,
  _prevState: ConfirmPaymentState,
  formData: FormData,
): Promise<ConfirmPaymentState> {
  const parsed = confirmPaymentSchema.safeParse({
    amount: formData.get("amount"),
    method: formData.get("method"),
    reference: formData.get("reference"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Debes iniciar sesión." };
  }

  // La RLS de registration_payments exige ser owner/manager de la
  // organización dueña del torneo de esta inscripción — el capitán nunca
  // puede autoconfirmarse el pago.
  const { error } = await supabase.from("registration_payments").insert({
    registration_id: registrationId,
    amount: parsed.data.amount,
    method: parsed.data.method ?? null,
    reference: parsed.data.reference ?? null,
    notes: parsed.data.notes ?? null,
    confirmed_by: user.id,
  });

  if (error) {
    return { error: "No se pudo confirmar el pago." };
  }

  revalidatePath(`/dashboard/torneos/${slug}/inscripciones`);
  return null;
}
