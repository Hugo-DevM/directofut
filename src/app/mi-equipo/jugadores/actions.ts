"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { playerSchema } from "@/lib/validations/player";

export type PlayerFormState = { error: string } | null;

export async function addPlayer(
  teamId: string,
  _prevState: PlayerFormState,
  formData: FormData,
): Promise<PlayerFormState> {
  const parsed = playerSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    jerseyNumber: formData.get("jerseyNumber"),
    position: formData.get("position"),
    photoUrl: formData.get("photoUrl"),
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

  const { data: player, error: playerError } = await supabase
    .from("players")
    .insert({
      captain_id: user.id,
      first_name: parsed.data.firstName,
      last_name: parsed.data.lastName,
      jersey_number: parsed.data.jerseyNumber ?? null,
      position: parsed.data.position ?? null,
      photo_url: parsed.data.photoUrl ?? null,
    })
    .select("id")
    .single();

  if (playerError || !player) {
    return { error: "No se pudo registrar al jugador." };
  }

  // La RLS de team_members exige que tanto el equipo como el jugador sean
  // del capitán que llama; si no, este insert falla.
  const { error: memberError } = await supabase.from("team_members").insert({
    team_id: teamId,
    player_id: player.id,
  });

  if (memberError) {
    return { error: "No se pudo agregar al jugador al equipo." };
  }

  revalidatePath("/mi-equipo/jugadores");
  return null;
}

export async function setPlayerStatus(
  teamMemberId: string,
  status: "activo" | "baja",
) {
  const supabase = await createClient();

  await supabase
    .from("team_members")
    .update({ status })
    .eq("id", teamMemberId);

  revalidatePath("/mi-equipo/jugadores");
}
