"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import {
  canRequestRegistration,
  requestRegistrationSchema,
} from "@/lib/validations/registration";

export type RegistrationFormState = { error: string } | null;

export async function requestRegistration(
  teamId: string,
  _prevState: RegistrationFormState,
  formData: FormData,
): Promise<RegistrationFormState> {
  const parsed = requestRegistrationSchema.safeParse({
    tournamentId: formData.get("tournamentId"),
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

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("status")
    .eq("id", parsed.data.tournamentId)
    .maybeSingle();

  if (!tournament || !canRequestRegistration(tournament.status)) {
    return { error: "Este torneo no acepta inscripciones en este momento." };
  }

  // Si ya existe una fila (por ejemplo rechazada o cancelada antes), se
  // reutiliza con un update en vez de insertar — unique(team_id,
  // tournament_id) impediría una segunda fila, y el diseño asume que se
  // puede volver a solicitar sobre la misma solicitud.
  const { data: existing } = await supabase
    .from("team_tournament_registrations")
    .select("id, status")
    .eq("team_id", teamId)
    .eq("tournament_id", parsed.data.tournamentId)
    .maybeSingle();

  if (existing) {
    if (existing.status !== "rechazada" && existing.status !== "cancelada") {
      return { error: "Ya tienes una solicitud activa para este torneo." };
    }

    const { error } = await supabase
      .from("team_tournament_registrations")
      .update({
        status: "pendiente",
        requested_by: user.id,
        requested_at: new Date().toISOString(),
        reviewed_by: null,
        reviewed_at: null,
        notes: null,
      })
      .eq("id", existing.id);

    if (error) {
      return { error: "No se pudo enviar la solicitud." };
    }
  } else {
    const { error } = await supabase.from("team_tournament_registrations").insert({
      team_id: teamId,
      tournament_id: parsed.data.tournamentId,
      requested_by: user.id,
    });

    if (error) {
      return { error: "No se pudo solicitar la inscripción." };
    }
  }

  revalidatePath("/mi-equipo/torneos");
  return null;
}

export async function cancelRegistration(registrationId: string) {
  const supabase = await createClient();

  // La RLS exige que la fila siga 'pendiente' y que el equipo sea del
  // capitán que llama; si no, este update no afecta ninguna fila.
  await supabase
    .from("team_tournament_registrations")
    .update({ status: "cancelada" })
    .eq("id", registrationId);

  revalidatePath("/mi-equipo/torneos");
}
